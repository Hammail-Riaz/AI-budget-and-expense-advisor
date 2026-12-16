import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import {
  TrendingUp,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  ChartNoAxesCombined,
  WalletCards,
} from "lucide-react";
import "./../assets/styles/auth.css";
import {useAuth} from "../context/AuthContext";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" width="19" height="19" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.9 6-15Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.2H5.9v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#EA4335" d="M12.8 27.7a12 12 0 0 1 0-7.4V15H5.9a20 20 0 0 0 0 18l6.9-5.3Z" />
      <path fill="#4285F4" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.9 15l6.9 5.3c1.6-4.7 6-8.2 11.2-8.2Z" />
    </svg>
  );
}

function AuthBrandPanel() {
  return (
    <aside className="auth-brand-panel">
      <div className="auth-brand-content">
        <Link to="/" className="auth-brand">
          <span className="auth-brand-icon">
            <WalletCards size={22} />
          </span>
          <span>SpendWise <b>AI</b></span>
        </Link>

        <div className="auth-brand-message">
          <span className="auth-eyebrow">
            <Sparkles size={14} /> SMARTER MONEY MANAGEMENT
          </span>

          <h1>
            Make your money
            <br />
            <span>work smarter.</span>
          </h1>

          <p>
            Understand your spending, build better habits, and make
            confident financial decisions with your personal AI finance
            companion.
          </p>
        </div>

        <div className="auth-preview-card">
          <div className="auth-preview-heading">
            <div>
              <small>YOUR FINANCES, SIMPLIFIED</small>
              <strong>Financial overview</strong>
            </div>
            <span className="auth-preview-icon">
              <ChartNoAxesCombined size={19} />
            </span>
          </div>

          <div className="auth-preview-visual">
            <div className="auth-preview-ring">
              <div>
                <strong>AI</strong>
                <small>powered</small>
              </div>
            </div>
            <div className="auth-preview-stats">
              <span><i className="auth-dot violet" /> Smart budgeting</span>
              <span><i className="auth-dot mint" /> Spending insights</span>
              <span><i className="auth-dot blue" /> Saving goals</span>
            </div>
          </div>

          <div className="auth-preview-footer">
            <ShieldCheck size={15} />
            <span>Designed to help you stay in control</span>
          </div>
        </div>

        <div className="auth-brand-footer">
          <span>Take control of your financial future.</span>
          <span>© {new Date().getFullYear()} SpendWise AI</span>
        </div>
      </div>
      <div className="auth-orb auth-orb-one" />
      <div className="auth-orb auth-orb-two" />
    </aside>
  );
}

function AuthInput({
  label,
  type = "text",
  placeholder,
  icon: Icon,
  registration,
  error,
  rightElement,
  autoComplete,
}) {
  return (
    <div className="auth-field">
      <label htmlFor={registration.name}>{label}</label>
      <div className={`auth-input-wrap ${error ? "has-error" : ""}`}>
        <Icon size={18} className="auth-input-icon" />
        <input
          id={registration.name}
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          {...registration}
        />
        {rightElement}
      </div>
      {error && <span className="auth-field-error">{error}</span>}
    </div>
  );
}

function AuthScreen({ mode = "login" }) {
  const isSignup = mode === "signup";
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");
  const { login, register } = useAuth();

  const {
    register : registerField,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onTouched",
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
    },
  });

  
  const onSubmit = async (values) => {
    try {
      setNotice("");
    
      if (isSignup) {
        await register(
          values.fullName,
          values.email,
          values.password
        );
      
        setNotice("Account created successfully!");
      } else {
        await login(
          values.email,
          values.password
        );
      
        setNotice("Login successful!");
      }
    
    } catch (error) {
      console.error("Authentication error:", error);
    
      setNotice(
        error.message || "Authentication failed. Please try again."
      );
    }
  };


  const handleGoogle = () => {
    setNotice("Google authentication will be available after OAuth integration.");
  };

  return (
    <main className="auth-page">
      <AuthBrandPanel />

      <section className="auth-form-panel">
        <div className="auth-mobile-brand">
          <Link to="/" className="auth-brand">
            <span className="auth-brand-icon">
              <TrendingUp size={21} />
            </span>
            <span>SpendWise <b>AI</b></span>
          </Link>
        </div>

        <div className="auth-form-container">
          <div className="auth-form-heading">
            <span className="auth-form-kicker">
              {isSignup ? "GET STARTED FOR FREE" : "WELCOME BACK"}
            </span>
            <h2>{isSignup ? "Create your account" : "Welcome back!"}</h2>
            <p>
              {isSignup
                ? "Start building healthier financial habits today."
                : "Sign in to continue managing your finances."}
            </p>
          </div>

          {/* <button
            type="button"
            className="auth-google-button"
            onClick={handleGoogle}
          >
            <GoogleIcon />
            <span>Continue with Google</span>
          </button>

          <div className="auth-divider">
            <span />
            <small>OR CONTINUE WITH EMAIL</small>
            <span />
          </div> */}

          <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
            {isSignup && (
              <AuthInput
                label="Full name"
                placeholder="Enter your full name"
                icon={UserRound}
                autoComplete="name"
                registration={registerField("fullName", {
                  required: "Please enter your full name.",
                  minLength: {
                    value: 2,
                    message: "Name must contain at least 2 characters.",
                  },
                  maxLength: {
                    value: 80,
                    message: "Name is too long.",
                  },
                })}
                error={errors.fullName?.message}
              />
            )}

            <AuthInput
              label="Email address"
              placeholder="you@example.com"
              icon={Mail}
              type="email"
              autoComplete="email"
              registration={registerField("email", {
                required: "Please enter your email address.",
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Please enter a valid email address.",
                },
              })}
              error={errors.email?.message}
            />

            <AuthInput
              label="Password"
              placeholder={isSignup ? "At least 8 characters" : "Enter your password"}
              icon={LockKeyhole}
              type={showPassword ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              registration={registerField("password", {
                required: "Please enter your password.",
                ...(isSignup
                  ? {
                      minLength: {
                        value: 8,
                        message: "Password must be at least 8 characters.",
                      },
                    }
                  : {}),
              })}
              error={errors.password?.message}
              rightElement={
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              }
            />

            {!isSignup && (
              <div className="auth-form-options">
                <label className="auth-remember">
                  <input type="checkbox" />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  className="auth-text-button"
                  onClick={() =>
                    setNotice("Password recovery will be available after backend integration.")
                  }
                >
                  Forgot password?
                </button>
              </div>
            )}

            {notice && (
              <div className="auth-notice" role="status">
                {notice}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit-button"
              disabled={isSubmitting}
            >
              <span>{isSignup ? "Create account" : "Sign in"}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          <p className="auth-switch">
            {isSignup ? "Already have an account?" : "Don't have an account?"}
            {" "}
            <Link to={isSignup ? "/login" : "/signup"}>
              {isSignup ? "Sign in" : "Create account"}
            </Link>
          </p>

          <div className="auth-security-note">
            <ShieldCheck size={15} />
            <span>Your financial information deserves to stay private.</span>
          </div>
        </div>

        <div className="auth-mobile-footer">
          © {new Date().getFullYear()} SpendWise AI
        </div>
      </section>
    </main>
  );
}

export function Login() {
  return <AuthScreen mode="login" />;
}

export function Signup() {
  return <AuthScreen mode="signup" />;
}
