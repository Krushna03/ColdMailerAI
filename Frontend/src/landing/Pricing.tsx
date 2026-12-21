import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Check } from "lucide-react";
import { ensureAuthenticated, useLogout } from "../helpers/tokenValidation";
import { useNavigate } from "react-router-dom";
import { usePayment } from "../hooks/usePayment";
import { useSelector } from "react-redux";
import { plans } from "../data/pricingData";
import EnterpriseContactDialog from "../components/payment/EnterpriseContactDialog";

export default function PricingSection() {
  const userData = useSelector((state: any) => state.auth.userData);
  const isAuthenticated = useSelector((state: any) => Boolean(state.auth.status));
  const navigate = useNavigate();
  const logoutUser = useLogout();
  const {
    processPayment,
    resetPaymentState,
  } = usePayment();
  const [showEnterpriseContact, setShowEnterpriseContact] = useState(false);

  const handleNavigation = async (planId: string) => {
    const selectedPlan = plans.find((plan) => plan.id === planId);

    if (selectedPlan?.isCustom) {
      setShowEnterpriseContact(true);
      return;
    }

    if (!ensureAuthenticated(isAuthenticated, logoutUser, {
      missingMessage: "Please Login First",
    })) return;

    if (isAuthenticated) {
      if (planId === "GETSTARTED") {
        navigate("/dashboard");
      } else {
        try {
          resetPaymentState();
          await processPayment(planId, {
            username: userData?.username,
            email: userData?.email,
            userId: userData?._id,
          });
        } catch (error) {
          console.error("Payment failed:", error);
        }
      }
    } else {
      navigate("/");
    }
  };

  return (
    <section className="w-full max-w-[1280px] mx-auto py-14 sm:py-20 lg:py-24 px-4 sm:px-10 lg:px-12">
      {/* Header */}
      <div className="max-w-2xl mb-12">
        <h2 className="text-2xl sm:text-4xl text-white font-medium tracking-[-0.03em] mb-3">
          Simple, transparent pricing
        </h2>
        <p className="text-sm sm:text-base text-gray-400">
          Start free, then scale your AI outreach, bulk lead generation, and automated campaigns.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
        {plans.map((plan, index) => (
          <Card
            key={index}
            className={`lt-card-lift group relative bg-surface-950 border rounded-xl p-3 sm:p-4 shadow-none flex flex-col justify-between ${
              plan.popular ? "border-brand ring-1 ring-brand" : "border-white/10"
            }`}
          >
            {plan.popular && (
              <div className="absolute -top-3 left-6">
                <span className="bg-brand text-white px-3 py-1 rounded-full text-[11px] font-medium">
                  Most Popular
                </span>
              </div>
            )}

            <CardHeader className="pb-5 pt-5">
              <div className="flex items-center justify-between mb-4">
                <CardTitle className="text-lg font-medium text-white">{plan.name}</CardTitle>
                <div className="w-9 h-9 bg-surface-900 border border-white/10 rounded-lg flex items-center justify-center transition-colors group-hover:border-brand/50 group-hover:bg-brand/10">
                  <plan.icon className="h-4 w-4 text-brand-300" />
                </div>
              </div>
              <div className="mb-2 flex items-baseline">
                <span className="text-3xl font-medium text-white font-mono">{plan.price}</span>
                {plan.price !== "Free" && plan.price !== "Custom" && (
                  <span className="text-sm text-gray-400 ml-1.5">/{plan.period}</span>
                )}
                {(plan.price === "Free" || plan.price === "Custom") && (
                  <span className="text-sm text-gray-400 ml-1.5">{plan.period}</span>
                )}
              </div>
              <CardDescription className="text-sm text-gray-400">{plan.description}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-6 flex-1 flex flex-col justify-between">
              <ul className="space-y-3">
                {plan.features.map((feature, featureIndex) => (
                  <li key={featureIndex} className="flex items-center text-gray-300">
                    <Check className="h-4 w-4 text-brand-300 mr-2.5 flex-shrink-0" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                className={`lt-btn-press w-full min-h-[44px] text-sm font-medium rounded-full shadow-none ${
                  plan.buttonVariant === "default"
                    ? "bg-brand hover:bg-brand-400 text-white"
                    : "bg-surface-900 border border-white/15 text-gray-200 hover:bg-white/5 hover:text-white"
                }`}
                variant={plan.buttonVariant as any}
                onClick={() => handleNavigation(plan.id)}
              >
                {plan.buttonText}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <EnterpriseContactDialog
        open={showEnterpriseContact}
        onOpenChange={setShowEnterpriseContact}
        defaultName={userData?.username || ""}
        defaultEmail={userData?.email || ""}
      />
    </section>
  );
}
