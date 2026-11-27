export default function InsightsCard({
  granaryTerm = 'Lumbung',
  commodityTerm = 'Gabah',
  alertCount = 0,
  onClick
}) {
  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick?.(); }}
      className="metric-art-card p-4 sm:p-5 flex flex-col justify-between text-white cursor-pointer min-h-[168px] bg-[#2D352E]"
    >
      {/* Atmospheric Farmland / Granary Background */}
      <img
        src="https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=500&q=80"
        alt="Gabah dan Kearifan Lumbung"
        className="absolute inset-0 w-full h-full object-cover opacity-80 transition-transform duration-700 hover:scale-105"
      />
      {/* Editorial Warm-Dark Gradient Scrim (Reference 3 Bottom-Right) */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#1A211D]/90 via-[#234232]/35 to-black/30" />

      {/* Top Left Minimal Pill */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[10px] font-semibold text-white">
          {alertCount} Peringatan
        </span>
      </div>

      {/* Bottom Editorial Title */}
      <div className="relative z-10 mt-auto">
        <p className="text-sm font-medium leading-snug text-white">
          {granaryTerm}, {commodityTerm},
          <span className="block text-white/85">Kearifan Adat</span>
        </p>
      </div>
    </div>
  );
}
