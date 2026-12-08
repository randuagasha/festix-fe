import Image from "next/image";

type AuthShowcasePanelProps = {
  headline: string;
  description: string;
};

export function AuthShowcasePanel({
  headline,
  description,
}: AuthShowcasePanelProps) {
  return (
    <div className="relative hidden overflow-hidden bg-[#0D1B2E] lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-10 xl:p-14">
      {/* Primary event photograph */}
      <Image
        src="/images/konser.jpeg"
        alt="Live concert atmosphere on Festix"
        fill
        priority
        sizes="50vw"
        className="object-cover object-[68%_center]"
      />

      {/* Navy/blue tonal blend preserving arena & stage-light atmosphere */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0D1B2E]/80 via-[#0D1B2E]/55 to-[#0D1B2E]/90" />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 75% 35%, rgba(0, 153, 255, 0.24) 0%, transparent 52%), radial-gradient(circle at 22% 78%, rgba(56, 189, 248, 0.16) 0%, transparent 46%), radial-gradient(ellipse at 50% 50%, rgba(13, 27, 46, 0.42) 0%, rgba(13, 27, 46, 0.72) 100%)",
        }}
      />

      {/* Subtle architectural ticket-stub motif framing centered copy */}
      <div className="relative z-10 w-full max-w-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-6 -inset-y-8 rounded-2xl border border-white/15 bg-[#0D1B2E]/35 shadow-2xl backdrop-blur-[2px]"
        >
          {/* Side ticket punch notches */}
          <span className="absolute -left-2.5 top-1/2 size-5 -translate-y-1/2 rounded-full border border-white/15 bg-[#0D1B2E]/90" />
          <span className="absolute -right-2.5 top-1/2 size-5 -translate-y-1/2 rounded-full border border-white/15 bg-[#0D1B2E]/90" />

          {/* Subtle translucent perforated stub line */}
          <span className="absolute inset-x-4 bottom-3 border-t border-dashed border-white/15" />

          {/* Top accent bar matching Tixora sky blue */}
          <span className="absolute left-1/2 top-0 h-0.5 w-16 -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent" />
        </div>

        {/* Centered promotional typography */}
        <div className="relative z-10 px-6 py-4 text-center">
          <p className="font-heading text-3xl font-bold leading-snug text-white drop-shadow-sm">
            {headline}
          </p>
          <p className="mt-4 font-sans text-sm leading-relaxed text-white/80">
            {description}
          </p>
        </div>
      </div>

      {/* Subtle bottom hairline */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-primary/35" />
    </div>
  );
}
