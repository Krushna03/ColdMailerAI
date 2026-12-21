import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Header } from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import { EmailOutput } from "../components/email/EmailOutput";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useSelector } from "react-redux";
import { ensureAuthenticated, useLogout } from "../helpers/tokenValidation";
import { useErrorToast } from "../hooks/useErrorToast";
import { useEmail, useUpdateEmailIteration } from "../hooks/useEmail";
import Seo from "../components/common/Seo";
import { EmailRecord } from "../types/email";

export default function EmailOutputPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const token = useSelector((state: any) => Boolean(state.auth?.status));
  const logoutUser = useLogout();
  const showErrorToast = useErrorToast();

  const emailHistoryFromState = location.state?.email as EmailRecord | undefined;

  const initialData =
    emailHistoryFromState?._id === id && emailHistoryFromState?.generatedEmail
      ? emailHistoryFromState
      : undefined;

  const [newModification, setNewModification] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [images, setImages] = useState<File[]>([]);

  const {
    data: emailHistory,
    isLoading: fetchLoading,
    isError,
  } = useEmail(id, { initialData });

  useEffect(() => {
    if (isError) {
      setError("Failed to load email details. Please try again.");
      showErrorToast(new Error("Failed to load email details."), {
        title: "Error",
        fallback: "Failed to load email details.",
      });
    }
  }, [isError, showErrorToast]);

  const { mutate: iterateEmail, isPending: isGenerating } =
    useUpdateEmailIteration();

  const latestGeneratedEmail = useMemo(() => {
    if (emailHistory?.chatEmails?.length) {
      return emailHistory.chatEmails[emailHistory.chatEmails.length - 1]
        .generatedEmail;
    }
    return emailHistory?.generatedEmail || "";
  }, [emailHistory]);

  const generateNewEmailIteration = (e?: React.FormEvent, imageFiles?: File[]) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isGenerating) return;
    if (!newModification.trim()) return;
    if (!id) return;

    if (!ensureAuthenticated(token, logoutUser)) return;

    setError(null);

    iterateEmail(
      { emailId: id, modification: newModification, images: imageFiles },
      {
        onSuccess: () => {
          setNewModification("");
          setImages([]);
          toast({
            title: "Success",
            description: "New email iteration generated successfully",
            variant: "default",
          });
        },
        onError: (err: any) => {
          console.error("Iteration error:", err);
          if (err.response?.status === 401) {
            logoutUser("Session expired. Please log in again.");
            return;
          }
          setError(showErrorToast(err, { title: "Error" }) as any);
        },
      }
    );
  };

  return (
    <div className="h-screen overflow-y-hidden flex flex-col relative bg-surface-900 z-0">
      <Seo title="Your Email" noIndex />
      <div className="absolute top-20 -left-14 w-1/2 h-48 bg-brand opacity-30 blur-3xl pointer-events-none transform-gpu will-change-transform"></div>
      <div className="absolute bottom-20 right-0 w-1/2 h-40 bg-brand opacity-30 blur-3xl pointer-events-none transform-gpu will-change-transform"></div>

      <Sidebar />
      <Header />

      <main className="relative z-20 h-full custom-scroll flex-1 px-4 py-6 md:px-8 lg:px-14 overflow-y-auto transform-gpu [contain:paint]">
        {fetchLoading ? (
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-260px)]">
            <Loader2 className="h-12 w-12 animate-spin text-brand mb-4" />
            <p className="text-gray-200 text-lg font-medium">Loading email details...</p>
          </div>
        ) : !emailHistory ? (
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-260px)]">
            {error ? (
              <p className="text-red-400 text-lg font-medium">{error}</p>
            ) : (
              <p className="text-gray-300 text-lg font-medium">No email history loaded.</p>
            )}
            <Button
              onClick={() => navigate("/generate-email")}
              className="mt-4 bg-brand hover:bg-brand-400"
            >
              Go to Generator
            </Button>
          </div>
        ) : (
          <div className="w-full h-full pb-8">
            <EmailOutput
              emailId={id}
              leadId={emailHistory?.leadId}
              prompt={emailHistory?.prompt || ""}
              generatedEmail={latestGeneratedEmail}
              bottomPrompt={newModification}
              setBottomPrompt={setNewModification}
              onUpdate={generateNewEmailIteration}
              loading={isGenerating}
              updating={isGenerating}
              error={error}
              onBack={() => navigate("/generate-email")}
              images={images}
              setImages={setImages}
            />
          </div>
        )}
      </main>
    </div>
  );
}
