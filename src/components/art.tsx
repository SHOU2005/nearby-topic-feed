type Props = React.SVGProps<SVGSVGElement>;

/** Drawn, not a real map: it costs no map loads and shows no made-up places. */
export function MapArt({ className = "", ...props }: Props) {
  return (
    <svg aria-hidden viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className={`art ${className}`} {...props}>
      <rect width="1200" height="800" fill="#e9efe9" />
      <path d="M690-20 1010-20 960 210 720 250Z" fill="#c3e2c4" />
      <path d="M-20 520 210 470 300 650 250 820-20 820Z" fill="#c3e2c4" />
      <path d="M-20 250C190 200 300 330 470 380s300 40 420 190 210 170 330 160" fill="none" stroke="#a9d5e6" strokeWidth="66" />
      <g fill="none" stroke="#fff" strokeLinecap="round">
        <path strokeWidth="22" d="M-20 90 1220 330M330-20 560 820M-20 690 1220 470M900-20 1040 820" />
        <path strokeWidth="11" d="M130-20 300 820M560-20 760 820M720-20 900 820M1090-20 1200 640M-20 190 1220 430M-20 400 1220 590M-20 600 640 480M420 820 1220 660M-20 20 1220 210" />
      </g>
      <g fill="#fbfcfb" stroke="#f4c95d" strokeWidth="6">
        <path d="M-20 90 1220 330" fill="none" />
        <path d="M330-20 560 820" fill="none" />
      </g>
      {[[250, 300, 1], [610, 170, 1.300], [830, 390, 1.700], [1010, 250, 1.100], [690, 610, 1.200], [1090, 560, 1.400], [430, 560, 1]].map(([x, y, scale]) => (
        <g key={`${x}`} transform={`translate(${x} ${y}) scale(${scale})`}>
          <ellipse cy="2" rx="13" ry="5" fill="#14231f" opacity="0.18" />
          <path d="M0 0C-7-13-21-22-21-37a21 21 0 0 1 42 0C21-22 7-13 0 0Z" fill="#0b6250" />
          <circle cy="-37" r="8" fill="#fff" />
        </g>
      ))}
    </svg>
  );
}

/** Three posts from three platforms falling into one column. */
export function FeedArt({ className = "", ...props }: Props) {
  const cards = [
    { x: 330, y: 60, turn: -5, mark: "#563acc", media: "#ddd5f7" },
    { x: 400, y: 300, turn: 2, mark: "#f03", media: "#ffd6df" },
    { x: 350, y: 540, turn: -2, mark: "#0a6cff", media: "#d3e4ff" },
  ];
  return (
    <svg aria-hidden viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className={`art ${className}`} {...props}>
      <rect width="1200" height="800" fill="#f3e3c8" />
      {cards.map(({ x, y, turn, mark, media }) => (
        <g key={mark} transform={`translate(${x} ${y}) rotate(${turn} 250 110)`}>
          <rect width="500" height="215" rx="18" fill="#fff" />
          <rect x="316" y="24" width="160" height="167" rx="12" fill={media} />
          <circle cx="50" cy="52" r="24" fill={mark} />
          <rect x="88" y="36" width="130" height="12" rx="6" fill="#14231f" />
          <rect x="88" y="58" width="84" height="10" rx="5" fill="#b9c5c0" />
          <rect x="26" y="102" width="262" height="14" rx="7" fill="#14231f" />
          <rect x="26" y="130" width="226" height="14" rx="7" fill="#14231f" />
          <rect x="26" y="166" width="150" height="10" rx="5" fill="#b9c5c0" />
        </g>
      ))}
    </svg>
  );
}
