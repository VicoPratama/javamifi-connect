import type { ReactNode } from "react";
export const MessagePage = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <div className="page grid flex-1 place-content-center py-24 text-center"><h1 className="text-display-md font-bold">{title}</h1><p className="mx-auto mt-3 max-w-md text-base text-fg-2">{text}</p><div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div></div>
);
