export function PageIntro({
  title,
  description,
  className = "",
}: {
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.143] font-bold tracking-[-0.036em]">
        {title}
      </h1>
      {description && (
        <p className="text-base leading-[25px] text-muted">{description}</p>
      )}
    </div>
  );
}
