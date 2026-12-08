import { useId } from "react";

// Labelled input bound to a string state value
export function Field({ label, value, onChange, type = "number", children, ...rest }) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{label}</label>
      {type === "select"
        ? <select id={id} value={value} onChange={e => onChange(e.target.value)} {...rest}>{children}</select>
        : <input id={id} type={type} value={value} onChange={e => onChange(e.target.value)} {...rest} />}
    </>
  );
}

// A report appears below the form once the details step is done
export function ReportBox({ report }) {
  if (!report) return null;
  return <div tabIndex={-1} ref={el => el && el.focus({ preventScroll: true })}>{report.banner}{report.content}</div>;
}

export const Lock = ({ children }) => <div className="lock">{children}</div>;
