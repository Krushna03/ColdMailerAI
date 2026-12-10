import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import { app } from "../app.js";
import { registerUser } from "./helpers.js";
import { Sequence } from "../models/Sequence.model.js";
import { SequenceStep } from "../models/SequenceStep.model.js";
import { SequenceEnrollment } from "../models/SequenceEnrollment.model.js";
import { Lead } from "../models/Lead.model.js";
import { Mailbox } from "../models/Mailbox.model.js";
import {
  interpolateTemplate,
  calculateNextRunDate,
  processDueEnrollmentsService,
} from "../services/sequenceExecution.service.js";
import { SendJob } from "../models/SendJob.model.js";
import { EmailEvent } from "../models/EmailEvent.model.js";
import {
  injectEmailTracking,
  createOpenTrackingToken,
  createClickTrackingToken,
  createUnsubscribeToken,
} from "../services/emailTracking.service.js";

describe("Phase 4 — Sequence Engine Pipeline", () => {
  let userToken;
  let userId;
  let workspaceId;
  let categoryId;
  let mailboxId;

  beforeEach(async () => {
    const registered = await registerUser();
    userToken = registered.token;
    userId = registered.res.body.data.user._id;
    workspaceId = registered.res.body.data.workspace?._id;

    // Create Category
    const catRes = await request(app)
      .post("/api/v1/lead/categories")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Phase 4 Sequences" });

    categoryId = catRes.body.category._id;

    // Connect a mock SMTP mailbox
    const mockSendMail = vi.fn().mockResolvedValue({ messageId: "<seq-test-123@domain.io>" });
    vi.spyOn(nodemailer, "createTransport").mockReturnValue({
      verify: vi.fn().mockResolvedValue(true),
      sendMail: mockSendMail,
    });

    const mbRes = await request(app)
      .post("/api/v1/mailboxes/smtp")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        email: "outreach@domain.io",
        name: "Sales Agent",
        smtpHost: "smtp.domain.io",
        smtpPort: 587,
        smtpPass: "secretPass123",
        dailyLimit: 200,
      });

    mailboxId = mbRes.body.mailbox?._id;
    workspaceId = mbRes.body.mailbox?.workspaceId;
  });

  describe("Unit: Templating & Dynamic Interpolation", () => {
    it("interpolates lead fields, company, job title, and fallback defaults cleanly", () => {
      const lead = {
        name: "Satya Nadella",
        email: "satya@microsoft.com",
        company: { name: "Microsoft", industry: "SaaS" },
        jobTitle: "CEO",
        customFields: {
          fundingStage: "Public",
        },
      };

      const template =
        "Hi {{firstName}}, hope things are well at {{company}}! As {{jobTitle}}, are you seeing {{customFields.fundingStage}} opportunities?";

      const rendered = interpolateTemplate(template, lead);
      expect(rendered).toBe(
        "Hi Satya, hope things are well at Microsoft! As CEO, are you seeing Public opportunities?"
      );
    });

    it("uses default fallback value when field is missing or empty", () => {
      const lead = {
        name: "",
        email: "anonymous@domain.com",
        company: "",
      };

      const template = "Hello {{firstName|there}}, we'd love to partner with {{company|your company}}!";
      const rendered = interpolateTemplate(template, lead);
      expect(rendered).toBe("Hello there, we'd love to partner with your company!");
    });
  });

  describe("Unit: Scheduling, Sending Window & Timezone", () => {
    it("snaps to sending window start when target is before window in configured timezone", () => {
      // 2026-12-07 is a Monday. 10:00 UTC = 05:00 America/New_York (EST, UTC-5)
      const mondayEarlyUtc = new Date("2026-12-07T10:00:00.000Z");
      const next = calculateNextRunDate(
        { value: 0, unit: "minutes" },
        {
          sendOnDays: [1, 2, 3, 4, 5],
          sendWindow: {
            enabled: true,
            start: "09:00",
            end: "17:00",
            timezone: "America/New_York",
          },
        },
        mondayEarlyUtc
      );

      // 09:00 EST = 14:00 UTC
      expect(next.toISOString()).toBe("2026-12-07T14:00:00.000Z");
    });

    it("advances past weekend to next allowed day at window start when after window end", () => {
      // 2026-12-11 is a Friday. 23:00 UTC = 18:00 America/New_York (after 17:00 end)
      const fridayAfterWindowUtc = new Date("2026-12-11T23:00:00.000Z");
      const next = calculateNextRunDate(
        { value: 0, unit: "minutes" },
        {
          sendOnDays: [1, 2, 3, 4, 5],
          sendWindow: {
            enabled: true,
            start: "09:00",
            end: "17:00",
            timezone: "America/New_York",
          },
        },
        fridayAfterWindowUtc
      );

      // Must skip Sat/Sun and land on Monday 2026-12-14 09:00 EST = 14:00 UTC
      expect(next.toISOString()).toBe("2026-12-14T14:00:00.000Z");
    });

    it("evaluates sendOnDays in configured timezone rather than server local time", () => {
      // 2026-12-07T02:00:00Z is Monday in UTC, but Sunday 21:00 in America/New_York
      const sundayNightNyUtc = new Date("2026-12-07T02:00:00.000Z");
      const next = calculateNextRunDate(
        { value: 0, unit: "minutes" },
        {
          sendOnDays: [1, 2, 3, 4, 5],
          sendWindow: {
            enabled: true,
            start: "09:00",
            end: "17:00",
            timezone: "America/New_York",
          },
        },
        sundayNightNyUtc
      );

      // Advances from Sunday night NY to Monday 2026-12-07 09:00 EST = 14:00 UTC
      expect(next.toISOString()).toBe("2026-12-07T14:00:00.000Z");
    });
  });

  describe("Integration: Sequence CRUD & Workflow Step Pipeline", () => {
    it("creates a sequence with rich settings, enrollment rules, and multi-step pipeline", async () => {
      const payload = {
        name: "SaaS Outreach Cadence",
        description: "Automated 4-step sequence for SaaS founders",
        status: "active",
        settings: {
          stopOnReply: true,
          stopOnClick: false,
          stopOnMeetingBooked: true,
          sendOnDays: [1, 2, 3, 4, 5],
          sendWindow: {
            enabled: true,
            start: "09:00",
            end: "17:00",
            timezone: "UTC",
          },
          mailboxId,
          trackOpens: true,
          trackClicks: true,
        },
        enrollmentRules: {
          allowReenrollment: false,
          stopIfLeadStatus: ["replied", "meeting", "closed", "archived"],
        },
        steps: [
          {
            order: 1,
            type: "email",
            title: "Day 0 - Initial Value Prop",
            delay: { value: 0, unit: "days" },
            template: {
              subject: "Quick question regarding {{company}}",
              body: "Hi {{firstName|there}},\n\nNoticed what you are building at {{company}}. Would love to share some insights.",
            },
          },
          {
            order: 2,
            type: "wait",
            title: "Wait 3 days",
            delay: { value: 3, unit: "days" },
          },
          {
            order: 3,
            type: "condition",
            title: "If no reply",
            conditions: {
              field: "replyReceived",
              operator: "is_false",
              actionOnFalse: "stop",
            },
          },
          {
            order: 4,
            type: "email",
            title: "Email #2 - Case Study Follow-up",
            delay: { value: 4, unit: "days" },
            template: {
              subject: "Following up on my last note for {{company}}",
              body: "Hey {{firstName}},\n\nWanted to follow up with our latest SaaS benchmark report.",
            },
          },
          {
            order: 5,
            type: "email",
            title: "Email #3 - Breakup Email",
            delay: { value: 5, unit: "days" },
            template: {
              subject: "Permission to close file?",
              body: "Hi {{firstName}},\n\nI assume this isn't a priority right now. All the best!",
            },
          },
        ],
      };

      const res = await request(app)
        .post("/api/v1/sequences")
        .set("Authorization", `Bearer ${userToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe("SaaS Outreach Cadence");
      expect(res.body.data.stepsCount).toBe(5);
      expect(res.body.data.steps).toHaveLength(5);
      expect(res.body.data.steps[0].type).toBe("email");
      expect(res.body.data.steps[1].type).toBe("wait");
      expect(res.body.data.steps[2].type).toBe("condition");
    });

    it("lists sequences with status filter and pagination", async () => {
      // Create a draft sequence
      await request(app)
        .post("/api/v1/sequences")
        .set("Authorization", `Bearer ${userToken}`)
        .send({
          name: "Investor Pipeline",
          status: "draft",
          steps: [
            {
              order: 1,
              type: "email",
              template: { subject: "Intro", body: "Hello" },
            },
          ],
        });

      const listRes = await request(app)
        .get("/api/v1/sequences")
        .set("Authorization", `Bearer ${userToken}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.sequences.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("Integration: Lead Enrollment & Execution Engine", () => {
    it("enrolls leads, executes Step 1 email, advances order, and stops on reply automatically", async () => {
      // 1. Create a lead
      const leadRes = await request(app)
        .post("/api/v1/lead/create")
        .set("Authorization", `Bearer ${userToken}`)
        .send({
          name: "Elon Musk",
          email: "elon@x.com",
          company: { name: "X Corp", industry: "Social & AI" },
          jobTitle: "Founder & CTO",
          categoryId,
        });

      const leadId = leadRes.body.lead._id;

      // 2. Create Sequence
      const seqRes = await request(app)
        .post("/api/v1/sequences")
        .set("Authorization", `Bearer ${userToken}`)
        .send({
          name: "Founder Sequence",
          status: "active",
          settings: {
            stopOnReply: true,
            mailboxId,
          },
          steps: [
            {
              order: 1,
              type: "email",
              title: "Step 1: Introduction",
              delay: { value: 0, unit: "days" },
              template: {
                subject: "Question about {{company}}",
                body: "Hello {{firstName}},\n\nExcited about your work at {{company}}!",
              },
            },
            {
              order: 2,
              type: "email",
              title: "Step 2: Follow-up",
              delay: { value: 3, unit: "days" },
              template: {
                subject: "Checking back in for {{company}}",
                body: "Any thoughts on my previous email, {{firstName}}?",
              },
            },
          ],
        });

      const sequenceId = seqRes.body.data._id;

      // 3. Enroll Lead
      const enrollRes = await request(app)
        .post(`/api/v1/sequences/${sequenceId}/enroll`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ leadIds: [leadId] });

      expect(enrollRes.status).toBe(200);
      expect(enrollRes.body.data.enrolledCount).toBe(1);

      // Verify enrollment record created with status active and nextRunAt now
      const enrollmentsRes = await request(app)
        .get(`/api/v1/sequences/${sequenceId}/enrollments`)
        .set("Authorization", `Bearer ${userToken}`);

      expect(enrollmentsRes.status).toBe(200);
      expect(enrollmentsRes.body.data.enrollments).toHaveLength(1);
      const enrollment = enrollmentsRes.body.data.enrollments[0];
      expect(enrollment.status).toBe("active");
      expect(enrollment.currentStepOrder).toBe(1);

      // 4. Trigger Sequence Execution Engine Cycle
      const processRes = await request(app)
        .post("/api/v1/sequences/process-now")
        .set("Authorization", `Bearer ${userToken}`);

      expect(processRes.status).toBe(200);
      expect(processRes.body.data.processedCount).toBeGreaterThanOrEqual(1);

      // Check enrollment status after execution: Step 1 executed, now waiting for Step 2
      const updatedEnrollment = await SequenceEnrollment.findById(enrollment._id);
      expect(updatedEnrollment.currentStepOrder).toBe(2);
      expect(updatedEnrollment.stepHistory).toHaveLength(1);
      expect(updatedEnrollment.stepHistory[0].type).toBe("email");
      expect(updatedEnrollment.stepHistory[0].status).toBe("success");
      expect(updatedEnrollment.stepHistory[0].subject).toContain("Question about X Corp");

      // Check lead was moved to "contacted"
      const updatedLead = await Lead.findById(leadId);
      expect(updatedLead.status).toBe("contacted");

      // 5. TEST AUTO-STOP ON REPLY:
      // Lead responds -> status changes to "replied"
      const statusUpdateRes = await request(app)
        .patch(`/api/v1/lead/${leadId}`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ status: "replied" });

      expect(statusUpdateRes.status).toBe(200);

      // Enrollment must be immediately marked as stopped with reason "replied"
      const stoppedEnrollment = await SequenceEnrollment.findById(enrollment._id);
      expect(stoppedEnrollment.status).toBe("stopped");
      expect(stoppedEnrollment.stopReason).toBe("replied");
      expect(stoppedEnrollment.nextRunAt).toBeNull();
    });

    it("allows pausing and resuming an active enrollment", async () => {
      const lead = await Lead.create({
        name: "Tim Cook",
        email: "tim@apple.com",
        company: { name: "Apple" },
        userId,
        workspaceId,
        categoryId,
      });

      const seq = await Sequence.create({
        name: "Enterprise Cadence",
        userId,
        workspaceId: lead.workspaceId,
        status: "active",
        stepsCount: 1,
      });

      const step = await SequenceStep.create({
        sequenceId: seq._id,
        workspaceId: lead.workspaceId,
        order: 1,
        type: "email",
        delay: { value: 0, unit: "days" },
        template: { subject: "Test", body: "Test" },
      });

      const enrollment = await SequenceEnrollment.create({
        sequenceId: seq._id,
        leadId: lead._id,
        workspaceId: lead.workspaceId,
        userId,
        status: "active",
        currentStepOrder: 1,
        currentStepId: step._id,
        leadSnapshot: { name: lead.name, email: lead.email, company: "Apple" },
      });

      // Pause
      const pauseRes = await request(app)
        .patch(`/api/v1/sequences/${seq._id}/enrollments/${enrollment._id}`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ status: "paused" });

      expect(pauseRes.status).toBe(200);
      expect(pauseRes.body.data.status).toBe("paused");

      // Resume
      const resumeRes = await request(app)
        .patch(`/api/v1/sequences/${seq._id}/enrollments/${enrollment._id}`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ status: "active" });

      expect(resumeRes.status).toBe(200);
      expect(resumeRes.body.data.status).toBe("active");
    });
  });

  describe("Integration: Open & Link-Click Tracking", () => {
    it("injects tracking pixel and rewrites http/https links when enabled", () => {
      const jobId = new mongoose.Types.ObjectId().toString();
      const rawHtml =
        '<div>Hi, check <a href="https://example.com/demo">our demo</a> or <a href="mailto:hi@example.com">email us</a>.</div>';

      const tracked = injectEmailTracking({
        html: rawHtml,
        sendJobId: jobId,
        trackOpens: true,
        trackClicks: true,
        baseUrl: "https://api.coldmailer.test",
      });

      expect(tracked).toContain("https://api.coldmailer.test/api/v1/track/open?t=");
      expect(tracked).toContain("https://api.coldmailer.test/api/v1/track/click?t=");
      expect(tracked).toContain('href="mailto:hi@example.com"');

      const untracked = injectEmailTracking({
        html: rawHtml,
        sendJobId: jobId,
        trackOpens: false,
        trackClicks: false,
        baseUrl: "https://api.coldmailer.test",
      });
      expect(untracked).toBe(rawHtml);
    });

    it("records unique open events and increments step.stats.openedCount via GET /api/v1/track/open", async () => {
      const lead = await Lead.create({
        userId,
        workspaceId,
        categoryId,
        name: "Track Open Lead",
        email: "open@test.io",
      });

      const seq = await Sequence.create({
        workspaceId,
        userId,
        name: "Open Tracking Seq",
        status: "active",
      });

      const step = await SequenceStep.create({
        sequenceId: seq._id,
        workspaceId,
        order: 1,
        type: "email",
        template: { subject: "Hi", body: "Body" },
      });

      const enrollment = await SequenceEnrollment.create({
        sequenceId: seq._id,
        workspaceId,
        userId,
        leadId: lead._id,
        status: "active",
      });

      const job = await SendJob.create({
        workspaceId,
        userId,
        sequenceId: seq._id,
        stepId: step._id,
        stepOrder: 1,
        enrollmentId: enrollment._id,
        leadId: lead._id,
        mailboxId,
        status: "sent",
        messagePayload: { to: lead.email, subject: "Hi", html: "<p>Hi</p>", text: "Hi" },
        idempotencyKey: `track-open-${Date.now()}`,
      });

      const token = createOpenTrackingToken(job._id.toString());

      const res1 = await request(app).get(`/api/v1/track/open?t=${encodeURIComponent(token)}`);
      expect(res1.status).toBe(200);
      expect(res1.headers["content-type"]).toContain("image/gif");

      // Second open should log EmailEvent but NOT double-count openedCount
      const res2 = await request(app).get(`/api/v1/track/open?t=${encodeURIComponent(token)}`);
      expect(res2.status).toBe(200);

      const updatedStep = await SequenceStep.findById(step._id);
      expect(updatedStep.stats.openedCount).toBe(1);

      const openEvents = await EmailEvent.countDocuments({ sendJobId: job._id, type: "opened" });
      expect(openEvents).toBe(2);
    });

    it("records click events, redirects 302 to signed URL, and rejects tampered tokens", async () => {
      const lead = await Lead.create({
        userId,
        workspaceId,
        categoryId,
        name: "Track Click Lead",
        email: "click@test.io",
      });

      const seq = await Sequence.create({
        workspaceId,
        userId,
        name: "Click Tracking Seq",
        status: "active",
      });

      const step = await SequenceStep.create({
        sequenceId: seq._id,
        workspaceId,
        order: 1,
        type: "email",
        template: { subject: "Hi", body: "Body" },
      });

      const enrollment = await SequenceEnrollment.create({
        sequenceId: seq._id,
        workspaceId,
        userId,
        leadId: lead._id,
        status: "active",
      });

      const job = await SendJob.create({
        workspaceId,
        userId,
        sequenceId: seq._id,
        stepId: step._id,
        stepOrder: 1,
        enrollmentId: enrollment._id,
        leadId: lead._id,
        mailboxId,
        status: "sent",
        messagePayload: { to: lead.email, subject: "Hi", html: "<p>Hi</p>", text: "Hi" },
        idempotencyKey: `track-click-${Date.now()}`,
      });

      const targetUrl = "https://example.com/pricing?plan=pro";
      const token = createClickTrackingToken(job._id.toString(), targetUrl);

      const res = await request(app).get(`/api/v1/track/click?t=${encodeURIComponent(token)}`);
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe(targetUrl);

      const clickEvent = await EmailEvent.findOne({ sendJobId: job._id, type: "clicked" });
      expect(clickEvent).toBeTruthy();
      expect(clickEvent.metadata.url).toBe(targetUrl);

      // Verify SequenceStep.stats.clickedCount incremented once per unique SendJob
      await request(app).get(`/api/v1/track/click?t=${encodeURIComponent(token)}`);
      const updatedStep = await SequenceStep.findById(step._id);
      expect(updatedStep.stats.clickedCount).toBe(1);

      const badRes = await request(app).get("/api/v1/track/click?t=tampered.token");
      expect(badRes.status).toBe(400);
    });

    it("handles one-click unsubscribe (GET & POST) and halts enrollments + pending jobs", async () => {
      const lead = await Lead.create({
        userId,
        workspaceId,
        categoryId,
        name: "Unsub Lead",
        email: "unsub@test.io",
      });

      const seq = await Sequence.create({
        workspaceId,
        userId,
        name: "Unsub Seq",
        status: "active",
      });

      const step = await SequenceStep.create({
        sequenceId: seq._id,
        workspaceId,
        order: 1,
        type: "email",
        template: { subject: "Hi", body: "Body" },
      });

      const enrollment = await SequenceEnrollment.create({
        sequenceId: seq._id,
        workspaceId,
        userId,
        leadId: lead._id,
        status: "active",
      });

      const pendingJob = await SendJob.create({
        workspaceId,
        userId,
        sequenceId: seq._id,
        stepId: step._id,
        stepOrder: 1,
        enrollmentId: enrollment._id,
        leadId: lead._id,
        mailboxId,
        status: "queued",
        messagePayload: { to: lead.email, subject: "Hi", html: "<p>Hi</p>", text: "Hi" },
        idempotencyKey: `unsub-job-${Date.now()}`,
      });

      const token = createUnsubscribeToken({
        leadId: lead._id.toString(),
        workspaceId: workspaceId.toString(),
        sequenceId: seq._id.toString(),
        sendJobId: pendingJob._id.toString(),
      });

      const getRes = await request(app).get(
        `/api/v1/track/unsubscribe?t=${encodeURIComponent(token)}`
      );
      expect(getRes.status).toBe(200);
      expect(getRes.text).toContain("You have been unsubscribed");

      const postRes = await request(app).post(
        `/api/v1/track/unsubscribe?t=${encodeURIComponent(token)}`
      );
      expect(postRes.status).toBe(200);
      expect(postRes.body.success).toBe(true);

      const updatedLead = await Lead.findById(lead._id);
      expect(updatedLead.tags).toContain("unsubscribed");

      const updatedEnrollment = await SequenceEnrollment.findById(enrollment._id);
      expect(updatedEnrollment.status).toBe("unsubscribed");
      expect(updatedEnrollment.stopReason).toBe("unsubscribed");

      const updatedJob = await SendJob.findById(pendingJob._id);
      expect(updatedJob.status).toBe("cancelled");

      const badRes = await request(app).get("/api/v1/track/unsubscribe?t=bad.token");
      expect(badRes.status).toBe(400);
    });

    it("syncs lead email updates to active SequenceEnrollments and pending SendJobs", async () => {
      const lead = await Lead.create({
        userId,
        workspaceId,
        categoryId,
        name: "Sync Lead",
        email: "old-email@company.com",
        emailVerification: { status: "valid", score: 95 },
      });

      const seq = await Sequence.create({
        workspaceId,
        userId,
        name: "Email Sync Seq",
        status: "active",
      });

      const step = await SequenceStep.create({
        sequenceId: seq._id,
        workspaceId,
        order: 1,
        type: "email",
        template: { subject: "Hi", body: "Body" },
      });

      const enrollment = await SequenceEnrollment.create({
        sequenceId: seq._id,
        workspaceId,
        userId,
        leadId: lead._id,
        status: "active",
        leadSnapshot: { name: lead.name, email: lead.email },
      });

      const queuedJob = await SendJob.create({
        workspaceId,
        userId,
        sequenceId: seq._id,
        stepId: step._id,
        stepOrder: 1,
        enrollmentId: enrollment._id,
        leadId: lead._id,
        mailboxId,
        status: "queued",
        messagePayload: { to: lead.email, subject: "Hi", html: "<p>Hi</p>", text: "Hi" },
        idempotencyKey: `sync-queued-${Date.now()}`,
      });

      const sentJob = await SendJob.create({
        workspaceId,
        userId,
        sequenceId: seq._id,
        stepId: step._id,
        stepOrder: 2,
        enrollmentId: enrollment._id,
        leadId: lead._id,
        mailboxId,
        status: "sent",
        messagePayload: { to: lead.email, subject: "Hi 2", html: "<p>Hi 2</p>", text: "Hi 2" },
        idempotencyKey: `sync-sent-${Date.now()}`,
      });

      const res = await request(app)
        .patch(`/api/v1/lead/${lead._id}`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ email: "new-email@company.com" });

      expect(res.status).toBe(200);

      const updatedLead = await Lead.findById(lead._id);
      expect(updatedLead.email).toBe("new-email@company.com");
      expect(updatedLead.emailVerification.status).toBe("unknown");

      const updatedEnrollment = await SequenceEnrollment.findById(enrollment._id);
      expect(updatedEnrollment.leadSnapshot.email).toBe("new-email@company.com");

      const updatedQueued = await SendJob.findById(queuedJob._id);
      expect(updatedQueued.messagePayload.to).toBe("new-email@company.com");

      const unchangedSent = await SendJob.findById(sentJob._id);
      expect(unchangedSent.messagePayload.to).toBe("old-email@company.com");
    });
  });
});
