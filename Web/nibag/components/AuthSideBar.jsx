import Image from "next/image";
import { FaCheck } from "react-icons/fa";

export default function AuthSideBar({ title, subtitle }) {
  return (
    <aside className="hidden lg:flex lg:w-[42%] bg-[#0F3D2E] text-white flex-col justify-between p-14 min-h-screen">
      {/* Logo officiel agrandi */}
      <div className="flex items-center gap-4">
        <Image
          src="/NibagLogoBlanc.png"
          alt="Logo NIBAG"
          width={60}
          height={60}
          className="rounded-2xl"
          priority
        />
        <span className="font-[family-name:var(--font-bricolage)] font-extrabold text-4xl xl:text-5xl tracking-tight">
          nibag
        </span>
      </div>

      {/* Texte central agrandi */}
      <div className="my-auto max-w-md">
        <h1 className="font-[family-name:var(--font-bricolage)] font-extrabold text-5xl xl:text-[54px] leading-[1.08] mb-6">
          {title}
        </h1>
        <p className="text-white/85 text-lg xl:text-xl leading-relaxed">
          {subtitle}
        </p>
      </div>

      {/* Avantage unique agrandi */}
      <div className="flex items-center gap-3.5 text-base xl:text-lg text-white/95 font-medium">
        <FaCheck className="text-[#F28C28] shrink-0 text-xl" />
        <span>Des recommandations selon vos achats</span>
      </div>
    </aside>
  );
}