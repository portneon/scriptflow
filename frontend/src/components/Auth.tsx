import React, { useState } from 'react';
import { loginUser, registerUser, checkUsername, checkEmail } from '../services/api';
// import { sign } from 'crypto';

interface AuthProps {
  onSuccess: (username: string, isPremium: boolean) => void;
}

export const Auth: React.FC<AuthProps> = ({ onSuccess }) => {
  // Login Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Registration Wizard State
  const [regUsername, setRegUsername] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [signupStep, setSignupStep] = useState(1);

  // Username availability checking states
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);

  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const handleUsernameAvailablityCheck = (username: string) => {
    console.log("inside handle username availablity check ", username)
    if (!username) {
      setUsernameAvailable(null);
      setUsernameError(null);
      setCheckingUsername(false);
      return;
    }

    if (username.length < 3) {
      setUsernameAvailable(false);
      setUsernameError('Username must be at least 3 characters long.');
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setUsernameAvailable(false);
      setUsernameError('Username can only contain letters, numbers, and underscores.');
      return;
    }


    setUsernameAvailable(null);
    setUsernameError(null);
    setCheckingUsername(true);
    console.log("outside checkUsernameWithState", signupStep)


    const checkUsernameWithState = async () => {
      try {
        console.log("checkUsernameWithState", signupStep)

        const res = await checkUsername(username);
        if (regUsername.trim() === username) {
          setUsernameAvailable(res.available);
          console.log(res, "signup step inside")
          if (!res.available) {
            setUsernameError('Username is already taken.');
          } else {
            setUsernameError(null);
          }
        }
      } catch (err: any) {
        if (regUsername.trim() === username) {
          setUsernameAvailable(null);
          setUsernameError('Error checking username availability.');
        }
      } finally {
        if (regUsername.trim() === username) {
          setCheckingUsername(false);
        }
      }
    };

    const delayDebounceFn = setTimeout(() => {
      checkUsernameWithState();
    }, 500);

    return () => {
      clearTimeout(delayDebounceFn);
    };
  };



  const handleEmailAvailablityCheck = (emailToCheck: string) => {
    if (!emailToCheck) {
      setEmailAvailable(null);
      setEmailError(null);
      setCheckingEmail(false);
      return;
    }
    setEmailAvailable(null);
    setEmailError(null);
    setCheckingEmail(true);

    const checkEmailWithState = async () => {
      try {
        const res = await checkEmail(emailToCheck);
        if (email.trim() === emailToCheck) {
          setEmailAvailable(res.available);
          if (!res.available) {
            setEmailError('Email is already taken.');
          } else {
            setEmailError(null);
          }
        }
      } catch (err: any) {
        if (email.trim() === emailToCheck) {
          setEmailAvailable(null);
          setEmailError('Error checking email availability.');
        }
      } finally {
        if (email.trim() === emailToCheck) {
          setCheckingEmail(false);
        }
      }
    };

    const delayDebounceFn2 = setTimeout(() => {
      checkEmailWithState();
    }, 500);
    
    return () => {
      clearTimeout(delayDebounceFn2);
    };
  };

  React.useEffect(() => {
    if (signupStep != 1) {
      return;
    }
    console.log("use effect working with signup step ", signupStep)

    const trimmedUsername = regUsername.trim();

    return handleUsernameAvailablityCheck(trimmedUsername);
  }, [regUsername, signupStep]);
  /*

  Adding extra useEffect just to make depency seprated for both the operations 
  

  */
  React.useEffect(() => {
    if (signupStep != 4) {
      return;
    }

    return handleEmailAvailablityCheck(email.trim());
  }, [signupStep, email])
  // Ethereal background effect on mouse movement
  React.useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / window.innerHeight;
      const orbs = document.querySelectorAll('.floating-orb');
      orbs.forEach((orb: any, index: number) => {
        const speed = (index + 1) * 20;
        orb.style.transform = `translate(${x * speed}px, ${y * speed}px)`;
      });
    };
    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleNextStep = () => {
    setError(null);
    if (signupStep === 1) {
      if (!regUsername.trim()) {
        setError('Username is required.');
        return;
      }
    }
    if (signupStep === 5) {
      if (!email.trim() && !phone.trim()) {
        setError('Either email address or phone number is required to continue.');
        return;
      }
    }
    setSignupStep(prev => prev + 1);
  };

  const handlePrevStep = () => {
    setError(null);
    if (signupStep > 1) {
      setSignupStep(prev => prev - 1);
    } else {
      setIsRegisterMode(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      if (isRegisterMode) {
        if (!regUsername.trim() || !regPassword.trim()) {
          throw new Error('Username and password are required.');
        }
        if (!email.trim() && !phone.trim()) {
          throw new Error('Either email address or phone number is required.');
        }

        await registerUser({
          username: regUsername.trim(),
          password: regPassword.trim(),
          email: email.trim() || null,
          phone: phone.trim() || null,
          first_name: firstName.trim() || null,
          last_name: lastName.trim() || null,
          dob: dob || null
        });

        setIsRegisterMode(false);
        setSuccess('Account created successfully! Please sign in.');

        // Reset states
        setRegUsername('');
        setFirstName('');
        setLastName('');
        setEmail('');
        setPhone('');
        setDob('');
        setRegPassword('');
        setSignupStep(1);
      } else {
        const data = await loginUser(username, password);
        onSuccess(data.username, !!data.isPremium);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    setError(null);
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onSuccess('GoogleUser', false);
    }, 1000);
  };

  if (isRegisterMode) {
    const stepDetails = [
      {
        title: 'Choose your pen name.',
        description: 'This will be your unique identifier (Instagram handle style).',
        placeholder: 'Username',
        value: regUsername,
        setValue: setRegUsername,
        type: 'text',
        required: true
      },
      {
        title: 'What is your first name?',
        description: 'Optional. We\'d love to know what to call you.',
        placeholder: 'First Name',
        value: firstName,
        setValue: setFirstName,
        type: 'text',
        required: false
      },
      {
        title: 'What is your last name?',
        description: 'Optional. Your family name or pen name surname.',
        placeholder: 'Last Name',
        value: lastName,
        setValue: setLastName,
        type: 'text',
        required: false
      },
      {
        title: 'What is your email address?',
        description: 'Used for login and script recovery.',
        placeholder: 'Email Address',
        value: email,
        setValue: setEmail,
        type: 'email',
        required: false
      },
      {
        title: 'What is your phone number?',
        description: 'Used for secure verification (at least Email or Phone is required).',
        placeholder: 'Phone Number',
        value: phone,
        setValue: setPhone,
        type: 'tel',
        required: false
      },
      {
        title: 'What is your date of birth?',
        description: 'Optional. Used to verify writer age eligibility.',
        placeholder: 'YYYY-MM-DD',
        value: dob,
        setValue: setDob,
        type: 'date',
        required: false
      },
      {
        title: 'Secure your account.',
        description: 'Make it strong and memorable.',
        placeholder: 'Password',
        value: regPassword,
        setValue: setRegPassword,
        type: 'password',
        required: true
      }
    ];

    const currentStep = stepDetails[signupStep - 1];
    const progressPercent = (signupStep / 7) * 100;

    const isStepValid = () => {
      if (signupStep === 1) {
        return !!regUsername.trim() && usernameAvailable === true && !checkingUsername;
      }
      if (signupStep === 7) return !!regPassword.trim();
      if (signupStep == 4) {
        if (!email.trim()) return true;
        return emailAvailable === true && !checkingEmail;
      }
      if (signupStep === 5) {
        return !!email.trim() || !!phone.trim();
      }
      return true;
    };

    return (
      <div className="font-body-md text-on-background flex flex-col items-center justify-center min-h-screen relative w-full px-4 overflow-hidden select-none">
        {/* Atmospheric Background Elements */}
        <div className="floating-orb" style={{ top: '-100px', left: '-100px' }} />
        <div className="floating-orb" style={{ bottom: '-100px', right: '-100px', animationDelay: '-5s' }} />

        <main className="w-full max-w-[500px] flex flex-col items-center space-y-6">
          {/* Brand Identity */}
          <header className="text-center space-y-1">
            <h1 className="font-display text-4xl font-light text-primary tracking-tighter">Patkatha</h1>
            <p className="font-label-md text-xs text-secondary tracking-widest uppercase opacity-60">Account Setup</p>
          </header>

          {/* Main Interaction Island */}
          <section className="glass-island w-full rounded-2xl p-8 flex flex-col items-center space-y-8 bg-surface-container-low/40 dark:bg-inverse-surface/10 backdrop-blur-xl border border-outline-variant/20 shadow-md">
            <div className="w-full space-y-2 text-center flex flex-col items-center">
              <span className="font-label-md text-primary dark:text-primary-fixed-dim bg-primary/10 px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                Step {signupStep} of 7
              </span>
              <h2 className="font-display text-2xl font-light text-on-surface">
                {currentStep.title}
              </h2>
              <p className="text-xs text-secondary/70">
                {currentStep.description}
              </p>
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-red-100/30 border border-error text-error px-4 py-3 rounded-lg text-xs w-full text-center">
                {error}
              </div>
            )}

            {/* Input Field */}
            <div className="w-full max-w-sm flex flex-col items-center space-y-4">
              <div className="w-full input-underline pt-6 pb-2 relative transition-all duration-300">
                <input
                  autoComplete="off"
                  className="peer w-full bg-transparent border-none text-center font-display text-2xl focus:ring-0 placeholder-transparent text-on-surface focus:outline-none"
                  id={`signup-${currentStep.placeholder.toLowerCase().replace(' ', '-')}`}
                  placeholder={currentStep.placeholder}
                  value={currentStep.value}
                  onChange={(e) => currentStep.setValue(e.target.value)}
                  type={currentStep.type}
                  required={currentStep.required}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (signupStep < 7 && isStepValid()) {
                        handleNextStep();
                      } else if (signupStep === 7 && isStepValid()) {
                        handleSubmit(e);
                      }
                    }
                  }}
                />
                <label
                  htmlFor={`signup-${currentStep.placeholder.toLowerCase().replace(' ', '-')}`}
                  className="absolute left-1/2 -translate-x-1/2 top-0 text-[10px] font-bold uppercase tracking-wider text-primary dark:text-primary-fixed-dim transition-all duration-300 pointer-events-none
                             peer-placeholder-shown:top-6 peer-placeholder-shown:text-2xl peer-placeholder-shown:text-outline/30 peer-placeholder-shown:font-light peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal
                             peer-focus:top-0 peer-focus:text-[10px] peer-focus:text-primary dark:peer-focus:text-primary-fixed-dim peer-focus:font-bold peer-focus:uppercase peer-focus:tracking-wider"
                >
                  {currentStep.placeholder}
                </label>
              </div>
              {signupStep === 1 && (
                <div className="text-xs h-5 transition-all duration-300">
                  {checkingUsername && <span className="text-secondary opacity-70 animate-pulse">Checking availability...</span>}
                  {!checkingUsername && usernameAvailable === true && <span className="text-green-500 flex items-center justify-center gap-1 font-semibold"><span className="material-symbols-outlined text-[14px]">check_circle</span> Username available</span>}
                  {!checkingUsername && usernameError && <span className="text-error flex items-center justify-center gap-1 font-semibold"><span className="material-symbols-outlined text-[14px]">cancel</span> {usernameError}</span>}
                </div>
              )}
              {signupStep === 4 && (
                <div className="text-xs h-5 transition-all duration-300">
                  {checkingEmail && <span className="text-secondary opacity-70 animate-pulse">Checking availability...</span>}
                  {!checkingEmail && emailAvailable === true && <span className="text-green-500 flex items-center justify-center gap-1 font-semibold"><span className="material-symbols-outlined text-[14px]">check_circle</span> Email available</span>}
                  {!checkingEmail && emailError && <span className="text-error flex items-center justify-center gap-1 font-semibold"><span className="material-symbols-outlined text-[14px]">cancel</span> {emailError}</span>}
                </div>
              )}
            </div>

            {/* Progress Indicator */}
            <div className="w-64 space-y-2">
              <div className="progress-line rounded-full h-[3px]">
                <div
                  className="progress-fill rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between font-label-sm text-[10px] text-secondary/60 px-1 font-bold uppercase tracking-wider">
                <span>Identity</span>
                <span>{7 - signupStep} Steps remaining</span>
              </div>
            </div>
          </section>

          {/* Navigation Actions */}
          <footer className="flex items-center space-x-6">
            <button
              type="button"
              onClick={handlePrevStep}
              className="font-label-md text-secondary/70 hover:text-primary hover:bg-secondary/5 font-semibold text-xs flex items-center gap-1 px-4 py-2.5 rounded-xl transition-all"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Back
            </button>
            <button
              type="button"
              onClick={(e) => {
                if (signupStep < 7) {
                  handleNextStep();
                } else {
                  handleSubmit(e);
                }
              }}
              disabled={loading || !isStepValid()}
              className="group relative flex items-center gap-2 bg-primary text-white hover:bg-primary/95 disabled:opacity-50 disabled:pointer-events-none px-6 py-2.5 rounded-full font-label-md font-semibold text-xs shadow-md shadow-primary/20 hover:scale-105 active:scale-95 transition-all duration-300"
            >
              {signupStep === 7 ? (loading ? 'Creating Account...' : 'Finish Signup') : 'Next Step'}
              <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-0.5">arrow_forward</span>
            </button>
          </footer>
        </main>
      </div>
    );
  }

  return (
    <div className="font-body-md text-on-background flex items-center justify-center min-h-screen relative w-full px-4 overflow-hidden">
      {/* Atmospheric Background Elements */}
      <div className="floating-orb" style={{ top: '-100px', left: '-100px' }} />
      <div className="floating-orb" style={{ bottom: '-100px', right: '-100px', animationDelay: '-5s' }} />

      {/* Login Container (Floating Island) */}
      <main className="w-full max-w-[440px] p-8 bg-surface-container-low rounded-xl flex flex-col items-center gap-8 relative z-10 transition-all duration-700 hover:shadow-[0_20px_50px_rgba(0,0,0,0.06)] border border-outline-variant/20">

        {/* Brand Identity */}
        <header className="text-center space-y-2">
          <h1 className="font-display text-5xl font-light text-primary tracking-tighter">Patkatha</h1>
          <p className="font-label-md text-sm text-secondary tracking-widest uppercase opacity-60">Creative Space</p>
        </header>

        {/* Social Auth */}
        <div className="w-full space-y-4">
          <button
            onClick={handleGoogleSignIn}
            className="w-full h-14 flex items-center justify-center gap-4 rounded-lg bg-white/40 hover:bg-white/60 border-[0.5px] border-white/20 transition-all duration-300 active:scale-[0.98] group"
          >
            <svg fill="none" height="20" viewBox="0 0 24 24" width="20" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"></path>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
            </svg>
            <span className="font-label-md text-sm font-medium text-on-surface">Continue with Google</span>
          </button>
          <div className="flex items-center gap-4 py-2">
            <div className="h-[0.5px] flex-1 bg-outline-variant/40"></div>
            <span className="font-label-sm text-xs text-outline/50 uppercase">or login</span>
            <div className="h-[0.5px] flex-1 bg-outline-variant/40"></div>
          </div>
        </div>

        {/* Form */}
        <form className="w-full space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-100/30 border border-error text-error p-3 rounded-lg text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-100/30 border border-green-500 text-green-700 p-3 rounded-lg text-sm">
              {success}
            </div>
          )}

          <div className="space-y-1">
            <label className="font-label-sm text-xs text-secondary px-1" htmlFor="username">Email or Phone Number</label>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline/60 group-focus-within:text-primary transition-colors">alternate_email</span>
              <input
                className="w-full h-14 pl-12 pr-4 bg-white/30 border-[0.5px] border-white/20 rounded-lg font-body-md text-base text-on-surface focus:bg-white/50 focus:ring-1 focus:ring-primary/20 focus:outline-none transition-all duration-300"
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="emailID or phone number"
                type="text"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center px-1">
              <label className="font-label-sm text-xs text-secondary" htmlFor="password">Password</label>
              {!isRegisterMode && (
                <a className="font-label-sm text-xs text-primary hover:opacity-70 transition-opacity" href="#">Forgot?</a>
              )}
            </div>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline/60 group-focus-within:text-primary transition-colors">lock</span>
              <input
                className="w-full h-14 pl-12 pr-12 bg-white/30 border-[0.5px] border-white/20 rounded-lg font-body-md text-base text-on-surface focus:bg-white/50 focus:ring-1 focus:ring-primary/20 focus:outline-none transition-all duration-300"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                type={showPassword ? "text" : "password"}
                required
              />
              <button
                className="absolute right-4 top-1/2 -translate-y-1/2 text-outline/60 hover:text-primary"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                <span className="material-symbols-outlined">{showPassword ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
          </div>

          <button
            className="w-full h-14 bg-primary text-white rounded-lg font-headline-md text-sm font-semibold tracking-wide shadow-lg shadow-primary/10 hover:shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 transition-all duration-300"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Processing...' : 'Sign In'}
          </button>
        </form>

        <footer className="text-center">
          <p className="font-body-md text-sm text-secondary/60">
            New to Patkatha?{' '}
            <button
              onClick={() => {
                setIsRegisterMode(true);
                setError(null);
                setSuccess(null);
                setSignupStep(1);
              }}
              className="text-primary font-bold hover:underline decoration-primary/30 underline-offset-4"
            >
              Create account
            </button>
          </p>
        </footer>
      </main>

      {/* Global Decoration */}
      <div className="fixed top-8 left-8 w-64 h-64 opacity-20 pointer-events-none">
        <img
          className="w-full h-full object-cover rounded-full mix-blend-multiply filter grayscale contrast-125"
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCfNICPzooEzMuRFN8JkMQG0SBIMpvV8LxgB4U_aioDT8qGA36NZbaAZRAphh4fkcE-bhyluIddMWX6junbkkCWNMuC_2ThLXpzHiqNQFXH5eU-TkQTBNlDn69l3OqIWiJWWxZAxe2hSADmVX4_p84cRaTfWxlddSMQJFtO5tW4rz9mQRe7IPdIHPLcLiQNmI5K-e0LXftH5px6J7Mz8xlzhYLOTlPemt5-PYhj1cIjARC0W74W6j_z-uYui4vhpbVHnvi4-CCZ7geY"
          alt="Atmospheric geometry"
        />
      </div>
    </div>
  );
};
