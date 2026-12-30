
import { useState } from "react";
import {
    Ticket,
    Lock,
    Mail,
    Eye,
    EyeOff,
    LoaderCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useAuth } from "../../context/AuthContext";

const loginSchema = z.object({
    email: z.email("Enter a valid email address"),
    password: z.string().min(1, "Password is required"),
});

type LoginFormData = z.infer<typeof loginSchema>;

const LoginPage = () => {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);
    const [serverError, setServerError] = useState("");

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        mode: "onSubmit",
    });

    const onSubmit = async (data: LoginFormData) => {
        try {
            setServerError("");

            await login(data);

            navigate("/dashboard", { replace: true });
        } catch (error: unknown) {
            const message =
                typeof error === "object" &&
                error !== null &&
                "response" in error
                    ? (
                        error as {
                            response?: {
                                data?: {
                                    message?: string;
                                };
                            };
                        }
                    ).response?.data?.message
                    : undefined;

            setServerError(
                message ||
                "Login failed. Please check your credentials."
            );
        }
    };

    const emailRegistration = register("email");
    const passwordRegistration = register("password");

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-8">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl sm:p-8">

                {/* Header */}
                <header className="mb-8 text-center">
                    <div
                        className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600 text-white"
                        aria-hidden="true"
                    >
                        <Ticket size={30} />
                    </div>

                    <h1 className="text-2xl font-bold text-slate-900">
                        IT Ticket Management
                    </h1>

                    <p className="mt-2 text-sm text-slate-600">
                        Sign in to manage your support requests
                    </p>
                </header>

                {/* Login Form */}
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-5"
                    noValidate
                >
                    {/* Email */}
                    <div>
                        <label
                            htmlFor="email"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Email Address
                        </label>

                        <div className="relative">
                            <Mail
                                className="pointer-events-none absolute left-3 top-3 text-slate-500"
                                size={19}
                                aria-hidden="true"
                            />

                            <input
                                id="email"
                                {...emailRegistration}
                                type="email"
                                autoComplete="username"
                                placeholder="Enter your email"
                                aria-invalid={Boolean(errors.email)}
                                aria-describedby={
                                    errors.email
                                        ? "email-error"
                                        : undefined
                                }
                                className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-3 text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
                            />
                        </div>

                        {errors.email && (
                            <p
                                id="email-error"
                                role="alert"
                                className="mt-1 text-sm text-red-600"
                            >
                                {errors.email.message}
                            </p>
                        )}
                    </div>

                    {/* Password */}
                    <div>
                        <label
                            htmlFor="password"
                            className="mb-2 block text-sm font-medium text-slate-700"
                        >
                            Password
                        </label>

                        <div className="relative">
                            <Lock
                                className="pointer-events-none absolute left-3 top-3 text-slate-500"
                                size={19}
                                aria-hidden="true"
                            />

                            <input
                                id="password"
                                {...passwordRegistration}
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                placeholder="Enter your password"
                                aria-invalid={Boolean(errors.password)}
                                aria-describedby={
                                    errors.password
                                        ? "password-error"
                                        : undefined
                                }
                                className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-12 text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setShowPassword(previous => !previous)
                                }
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                                aria-pressed={showPassword}
                                className="absolute right-3 top-3 rounded text-slate-600 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2"
                            >
                                {showPassword ? (
                                    <EyeOff size={19} aria-hidden="true" />
                                ) : (
                                    <Eye size={19} aria-hidden="true" />
                                )}
                            </button>
                        </div>

                        {errors.password && (
                            <p
                                id="password-error"
                                role="alert"
                                className="mt-1 text-sm text-red-600"
                            >
                                {errors.password.message}
                            </p>
                        )}
                    </div>

                    {/* Backend Error */}
                    {serverError && (
                        <div
                            role="alert"
                            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                        >
                            {serverError}
                        </div>
                    )}

                    {/* Login Button */}
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isSubmitting && (
                            <LoaderCircle
                                size={18}
                                className="animate-spin"
                                aria-hidden="true"
                            />
                        )}

                        {isSubmitting
                            ? "Signing in..."
                            : "Sign In"}
                    </button>
                </form>

                {/* Footer */}
                <footer className="mt-8 text-center text-xs text-slate-600">
                    IT Ticket Management System
                </footer>
            </div>
        </main>
    );
};

export default LoginPage;
