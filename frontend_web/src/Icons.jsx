const paths = {
  home: "M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z",
  stethoscope: "M6 4v6a4 4 0 0 0 8 0V4M8 4v6M12 4v6M14 14a4 4 0 1 0 4 4M18 16v2",
  calendar: "M5 6h14v14H5zM5 10h14M8 4v4M16 4v4",
  pill: "M8.5 15.5 15.5 8.5a3.5 3.5 0 1 0-5-5L3.5 10.5a3.5 3.5 0 0 0 5 5zM9 9l6 6",
  chat: "M5 6h14v9H8l-3 3z",
  search: "M11 6a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM15.5 15.5 19 19",
  logout: "M10 7V5h8v14h-8v-2M4 12h10M11 9l3 3-3 3",
  user: "M12 12a3.5 3.5 0 1 0-3.5-3.5A3.5 3.5 0 0 0 12 12zM6 19a6 6 0 0 1 12 0",
  lock: "M8 11V8a4 4 0 0 1 8 0v3M6 11h12v9H6z",
  mail: "M4 7h16v10H4zM4 7l8 6 8-6",
  clock: "M12 7v5l3 2M12 4a8 8 0 1 0 8 8 8 8 0 0 0-8-8z",
};

export default function Icon({ name, size = 18 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
