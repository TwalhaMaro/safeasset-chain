import { useEffect } from "react";
import { Navigate, Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must contain at least 8 characters.")
});

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isLoading } = useAuth();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: ""
    }
  });

  useEffect(() => {
    document.title = "Login | SafeAsset";
  }, []);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function onSubmit(values) {
    try {
      await login(values);
      navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (error) {
      setError("root", { message: error.message });
    }
  }

  return (
    <div className="grid min-h-screen bg-app-canvas lg:grid-cols-[1.1fr_0.9fr]">
      <section className="hidden bg-app-navy px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="max-w-lg">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-3xl bg-app-emerald text-white">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <div>
              <p className="text-sm font-black uppercase tracking-[0.16em] text-emerald-300">
                SafeAsset
              </p>
              <h1 className="mt-2 text-4xl font-semibold tracking-tight">
                Institutional safety operations
              </h1>
            </div>
          </div>
          <p className="mt-8 text-lg leading-8 text-slate-300">
            Track assets, manage inspection workflows, and publish controlled public
            equipment records from a centralized institutional safety database.
          </p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
          <p className="text-sm font-semibold text-white">Phase 1 centralized demo</p>
          <p className="mt-2 text-sm leading-7 text-slate-300">
            This workspace uses the verified backend for authentication, dashboard
            metrics, inspection history, and public asset passports.
          </p>
        </div>
      </section>
      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="panel w-full max-w-lg p-8">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-app-emerald">
            Sign in
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-app-ink">
            Access the safety management workspace
          </h2>
          <p className="mt-3 text-sm leading-7 text-app-muted">
            Use your institution-issued credentials to continue.
          </p>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div>
              <label className="field-label" htmlFor="email">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="name@institution.local"
                {...register("email")}
              />
              {errors.email ? (
                <p className="mt-2 text-sm text-app-red">{errors.email.message}</p>
              ) : null}
            </div>
            <div>
              <label className="field-label" htmlFor="password">
                Password
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                {...register("password")}
              />
              {errors.password ? (
                <p className="mt-2 text-sm text-app-red">{errors.password.message}</p>
              ) : null}
            </div>
            {errors.root ? (
              <div className="rounded-2xl border border-app-red/20 bg-app-redSoft px-4 py-3 text-sm text-app-red">
                {errors.root.message}
              </div>
            ) : null}
            <Button
              type="submit"
              className="w-full"
              isLoading={isSubmitting || isLoading}
            >
              Sign in
            </Button>
          </form>

          <p className="mt-8 text-sm text-app-muted">
            Need public equipment information instead? Visit a public passport link such as{" "}
            <Link className="font-semibold text-app-emerald hover:underline" to="/passport/FE-001">
              /passport/FE-001
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
