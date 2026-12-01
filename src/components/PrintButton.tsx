"use client";

/** Opens the print dialog. Hidden on paper. */
export function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="btn-primary">Print</button>;
}
