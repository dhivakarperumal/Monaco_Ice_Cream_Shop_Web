import { Link } from "react-router-dom";
import {
  ArrowLeft,
  IceCreamCone,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";

const HERO_CONTENT = {
  login: {
    badge: "A Little Something Sweet",
    headingStart: "Make Room for Your",
    headingHighlight: "Favorite Scoop",
    headingEnd: "at MIC Monaco",
    description:
      "Sign in to your MIC Monaco account and stay connected with our ice cream shop and latest treats.",
    pills: [
      { label: "Ice Cream Favorites", icon: IceCreamCone },
      { label: "Sweet Shop Updates", icon: Sparkles },
      { label: "Offers & News", icon: Tag },
    ],
    footerText: "A sweeter moment, one scoop at a time.",
  },
  register: {
    badge: "Welcome to MIC Monaco",
    headingStart: "Your Next",
    headingHighlight: "Favorite Scoop",
    headingEnd: "Starts Here",
    description:
      "Create your MIC Monaco account and stay close to our ice cream, desserts, and shop updates.",
    pills: [
      { label: "Discover Ice Cream", icon: IceCreamCone },
      { label: "Shop News & Offers", icon: Tag },
      { label: "Sweet Moments", icon: Sparkles },
    ],
    footerText: "Join us for a little more sweetness.",
  },
};

function AuthHero({ image, variant = "login" }) {
  const content = HERO_CONTENT[variant] || HERO_CONTENT.login;
  const copyPosition = variant === "register" ? "mt-auto mb-5" : "my-auto pb-5";

  return (
    <section className="relative flex min-h-[280px] shrink-0 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#3B075B] via-[#50066F] to-[#26033D] p-5 text-white sm:min-h-[330px] sm:p-8 lg:min-h-screen lg:w-[58%] lg:p-12">
      {image ? (
        <>
          <img
            src={image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#26033D]/85 via-[#26033D]/35 to-[#26033D]/5" />
        </>
      ) : (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -right-20 top-1/4 h-80 w-80 rounded-full bg-[#D4A017]/20 blur-3xl" />
          <div className="absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-[#F8E7C2]/10 blur-3xl" />
          <IceCreamCone className="absolute right-10 top-1/3 h-44 w-44 rotate-12 text-white/10" />
        </div>
      )}

      {/* Top Row: Brand Logo + Back to Home */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <Link to="/" className="group flex items-center gap-3.5">
          <div className="h-12 w-12 overflow-hidden rounded-full border-2 border-[#F5C45E]/70 bg-[#3B075B] shadow-lg sm:h-14 sm:w-14">
            <img src="/Images/logo.png" alt="MIC Monaco Ice Cream" className="h-full w-full object-contain" />
          </div>
          <div className="leading-tight">
            <p className="text-xl font-black tracking-tight text-white sm:text-2xl">
              MIC <span className="text-[#F5C45E]">Monaco</span>
            </p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F8E7C2]/85">
              Ice Cream
            </p>
          </div>
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:border-[#F5C45E]/60 hover:bg-white/20"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Back to Home
        </Link>
      </div>

      {/* Bottom Copy & Highlights */}
      <div className={`relative z-10 max-w-2xl text-left ${copyPosition}`}>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C45E]/40 bg-[#3B075B]/75 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5C45E] backdrop-blur-md">
          <Sparkles size={12} aria-hidden="true" />
          {content.badge}
        </span>

        <h1 className="mt-4 text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-5xl">
          {content.headingStart}{" "}
          <span className="text-[#F5C45E]">{content.headingHighlight}</span>{" "}
          <span className="block sm:inline">{content.headingEnd}</span>
        </h1>

        <p className="mt-3 max-w-xl text-xs leading-relaxed text-[#F8E7C2]/90 sm:text-sm lg:mt-4 lg:text-base">
          {content.description}
        </p>

        <div className="mt-6 hidden items-center justify-start gap-2 text-xs font-semibold text-[#F8E7C2]/85 lg:flex">
          <div className="flex items-center gap-0.5 text-[#F5C45E]">
            {Array.from({ length: 5 }, (_, idx) => (
              <Star key={idx} size={13} className="fill-[#F5C45E]" aria-hidden="true" />
            ))}
          </div>
          <span>{content.footerText}</span>
        </div>

        {/* Feature Pills */}
        <div className="mt-6 hidden flex-wrap items-center justify-start gap-3 sm:flex">
          {content.pills.map((pill) => {
            const PillIcon = pill.icon;
            return (
              <span
                key={pill.label}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-md"
              >
                <PillIcon className="h-4 w-4 text-[#F5C45E]" aria-hidden="true" />
                {pill.label}
              </span>
            );
          })}
        </div>

        
      </div>
    </section>
  );
}

export default AuthHero;
