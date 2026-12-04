import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Logo } from "@/components/domain";
import { Button } from "@/components/ui/button";

export function NotFound() {
  return (
    <div className="grid min-h-[calc(100dvh-40px)] place-items-center bg-background px-6">
      <div className="max-w-md text-center">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-3xl bg-brand-sand text-ink-soft">
          <Compass className="h-7 w-7" />
        </div>
        <h1 className="font-display text-[28px]">This page has wandered off</h1>
        <p className="mt-2 text-[15px] text-ink-soft">The link may be old, or the page may have moved. Let's get you back on track.</p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button asChild><Link to="/">Demo home</Link></Button>
          <Button asChild variant="outline"><Link to="/parent">Parent portal</Link></Button>
          <Button asChild variant="outline"><Link to="/practitioner">Practitioner portal</Link></Button>
        </div>
      </div>
    </div>
  );
}
