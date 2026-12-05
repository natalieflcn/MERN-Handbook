interface IllustrationPlaceholderProps {
  className?: string;
}

// Temporary stand-in for a section illustration: a blank panel at the size
// the final artwork will take. It's decorative, so screen readers skip it.
function IllustrationPlaceholder({ className = "" }: IllustrationPlaceholderProps) {
  return (
    <div
      aria-hidden="true"
      className={`aspect-[4/3] min-w-0 rounded-[20px] bg-dark-100 ${className}`}
    />
  );
}

export default IllustrationPlaceholder;
