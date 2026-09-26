"use client";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    fullName?: string;
    email?: string;
    tier?: string;
    [key: string]: any;
  } | null;
}

export function UserProfileModal({ isOpen, onClose, user }: UserProfileModalProps) {
  if (!isOpen || !user) return null;

  const handleSignOut = () => {
    localStorage.removeItem("sentio_token");
    localStorage.removeItem("sentio_user");
    // Immediately redirect to the home / landing page
    window.location.href = "/";
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-[rgba(3,5,9,0.85)] backdrop-blur-sm">
      <div className="border border-slate-800 bg-[#090d16]/95 w-[90%] max-w-[420px] p-6 shadow-2xl rounded-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-xs font-bold text-slate-500 hover:text-white uppercase font-mono transition"
        >
          ✕ Close
        </button>

        <h2 className="text-base font-bold text-white uppercase tracking-wider font-mono mb-5">
          Trader Profile
        </h2>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3.5">
            <div>
              <span className="text-slate-500 text-[10px] font-bold block uppercase tracking-wider font-mono">
                Trader Name
              </span>
              <span className="text-white text-sm font-semibold">
                {user.fullName || "User Account"}
              </span>
            </div>

            <div>
              <span className="text-slate-500 text-[10px] font-bold block uppercase tracking-wider font-mono">
                Email Address
              </span>
              <span className="text-white font-mono text-xs">
                {user.email}
              </span>
            </div>

            <div>
              <span className="text-slate-500 text-[10px] font-bold block uppercase tracking-wider font-mono">
                Membership Tier
              </span>
              <span className="inline-block mt-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-indigo-400 tracking-widest font-mono">
                {user.tier} PLAN
              </span>
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className="w-full rounded-xl bg-rose-500/15 border border-rose-500/30 py-2.5 text-xs font-bold text-rose-400 transition hover:bg-rose-500/25 uppercase tracking-wider font-mono cursor-pointer"
          >
            Sign Out of Account
          </button>
        </div>
      </div>
    </div>
  );
}
