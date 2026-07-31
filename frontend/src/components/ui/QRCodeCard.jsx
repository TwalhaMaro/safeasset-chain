import { QRCodeSVG } from "qrcode.react";
import { ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";

export function QRCodeCard({ assetCode }) {
  const path = `/passport/${encodeURIComponent(assetCode)}`;
  const value = typeof window === "undefined" ? path : `${window.location.origin}${path}`;

  return (
    <div className="rounded-3xl bg-app-navy p-5 text-white">
      <div className="flex items-center gap-5">
        <div className="rounded-2xl bg-white p-3">
          <QRCodeSVG value={value} size={112} level="M" />
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-300">Public passport</p>
          <p className="mt-2 text-sm leading-6 text-slate-300">Scan to view approved safety information without signing in.</p>
          <Link className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-white hover:text-emerald-300" to={path}>
            Open public view <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
