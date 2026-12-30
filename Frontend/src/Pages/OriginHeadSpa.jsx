import React from "react";
import { Link } from "react-router-dom";
import {
  SparklesIcon,
  HeartIcon,
  MoonIcon,
  CloudIcon,
  HandRaisedIcon,
} from "@heroicons/react/24/outline";
import { FallingPetals } from "../Components/UI/SakuraBranches";

const TIMELINE = [
  {
    step: "01",
    title: "L’accueil",
    text: "Un moment d’échange et d’écoute pour comprendre vos besoins et personnaliser votre expérience.",
  },
  {
    step: "02",
    title: "Le diagnostic",
    text: "Une observation attentive de votre cuir chevelu afin d’adapter le soin à vos besoins.",
  },
  {
    step: "03",
    title: "Les massages",
    text: "Des gestes délicats, associés à différentes brosses, pour apaiser l’esprit, libérer les tensions et favoriser le lâcher-prise.",
  },
  {
    step: "04",
    title: "L’eau et la vapeur",
    text: "La douceur de l’arche d’eau et la chaleur enveloppante de la vapeur vous invitent à une relaxation profonde.",
  },
  {
    step: "05",
    title: "Le retour à soi",
    text: "Le soin s’achève en douceur, vous laissant profiter pleinement d’une sensation de sérénité et de légèreté.",
  },
];

const BENEFITS = [
  {
    icon: MoonIcon,
    title: "Amélioration de la qualité du sommeil",
  },
  {
    icon: HandRaisedIcon,
    title: "Réduction du stress et des tensions physiques",
  },
  {
    icon: SparklesIcon,
    title: "Lâcher prise",
  },
  {
    icon: CloudIcon,
    title: "Détoxification du cuir chevelu",
  },
  {
    icon: HeartIcon,
    title: "Stimulation de la microcirculation sanguine",
  },
];

function SectionRule() {
  return (
    <div
      className="relative z-10 mx-auto flex max-w-[260px] items-center justify-center gap-3 py-1"
      aria-hidden
    >
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#e8a8b2]/55" />
      <span className="h-1.5 w-1.5 rotate-45 bg-[#e8a8b2]" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#e8a8b2]/55" />
    </div>
  );
}

function OriginHeadSpa() {
  return (
    <div className="min-h-screen overflow-hidden bg-[#faf6f4]">
      <header className="relative flex min-h-[52vh] items-center justify-center overflow-hidden px-4 pb-16 pt-32 sm:min-h-[58vh] sm:pb-20 sm:pt-36 md:pb-0">
        <div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse 90% 70% at 50% 20%, #fff9f8 0%, transparent 55%),
              radial-gradient(ellipse 50% 50% at 0% 80%, rgba(248,213,218,0.45) 0%, transparent 50%),
              radial-gradient(ellipse 50% 50% at 100% 70%, rgba(232,168,178,0.3) 0%, transparent 50%),
              linear-gradient(180deg, #fdf8f6 0%, #faf6f4 100%)
            `,
          }}
        />
        <FallingPetals />

        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <p className="font-display text-sm tracking-[0.35em] text-[#c97886] uppercase">
            Comprendre le rituel
          </p>
          <h1 className="mt-4 font-display text-4xl font-medium text-[#6e5656] sm:text-5xl md:text-6xl">
            Le Head Spa{" "}
            <span className="font-alex-brush text-[#c97886]">Japonais</span>
          </h1>
          <div className="mx-auto mt-7 flex items-center justify-center gap-3">
            <span className="h-px w-12 bg-[#e8a8b2]/80" />
            <span className="h-1.5 w-1.5 rotate-45 bg-[#e8a8b2]" aria-hidden />
            <span className="h-px w-12 bg-[#e8a8b2]/80" />
          </div>
          <p className="mx-auto mt-7 max-w-2xl font-body text-base font-light leading-relaxed text-[#6e5656]/70 sm:text-lg">
            Un soin venu du Japon, on s’allonge, on ferme les yeux, et on se
            laisse porter.
          </p>
        </div>
      </header>

      <section className="relative bg-[#f3e9e6] py-10 sm:py-24 md:py-10">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#faf6f4] to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#faf6f4] to-transparent"
          aria-hidden
        />
        <SectionRule />
        <div className="relative mx-auto mt-10 max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
            <div className="text-center lg:text-left">
              <p className="font-display text-xs tracking-[0.28em] text-[#c97886] uppercase">
                En quelques mots
              </p>
              <h2 className="mt-3 font-display text-3xl  font-medium leading-snug text-[#6e5656] sm:text-4xl">
                Les origines du Head Spa japonais
              </h2>
              <div className="mx-auto mt-5 h-px w-14 bg-[#e8a8b2]/70 lg:mx-0" />
              <p className="mt-7 font-body text-justify text-base leading-relaxed text-[#6e5656]/70 sm:text-lg">
                Le Head Spa vient du Japon, un pays où chaque geste peut devenir
                un rituel, chaque soin un acte sacré. Il s’est inspiré du
                shiatsu, du bain traditionnel et de la recherche de l’équilibre
                intérieur.
              </p>
              <p className="mt-4 font-body text-justify  leading-relaxed text-[#6e5656]/70 sm:text-lg">
                Le Head Spa puise ses racines dans des traditions beaucoup plus
                anciennes, issues de l’Asie, notamment de la Chine et du Japon.
                Ces pratiques, ancrées dans la culture du soin global,
                considèrent le corps et l’esprit comme un tout indissociable. En
                Chine, depuis des millénaires, la médecine traditionnelle
                chinoise accorde une grande importance au crâne et au cuir
                chevelu. Le massage de la tête était déjà utilisé pour calmer
                les émotions, détendre le mental et relancer l’énergie vitale.
                Mais au-delà de la technique, le Japon a ajouté sa propre
                philosophie, celle du silence, de la lenteur et du respect
                profond de l’autre.
                <span className="mt-4 block">
                  C’est dans les spas japonais, puis dans certains salons haut
                  de gamme, qu’est né le Head Spa tel que nous le connaissons
                  aujourd’hui.
                </span>
              </p>
            </div>
            <p className="text-center font-display text-2xl italic leading-relaxed text-[#6e5656] sm:text-[1.85rem] lg:border-l lg:border-[#e8a8b2]/50 lg:pl-12 lg:text-left">
              « On prend soin du cuir chevelu, et le corps entier se détend. »
            </p>
          </div>
        </div>
      </section>

      <section className="relative bg-[#faf6f4] py-16 sm:py-20">
        <SectionRule />
        <div className="relative mx-auto mt-10 max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center sm:mb-16">
            <p className="font-display text-xs tracking-[0.28em] text-[#c97886] uppercase">
              Le rituel
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium text-[#6e5656] sm:text-4xl">
              Le soin, étape après étape
            </h2>
            <p className="mx-auto mt-4 max-w-xl font-body text-base text-[#6e5656]/65"></p>
          </div>

          <ol className="relative mx-auto max-w-3xl lg:hidden">
            <span
              className="absolute bottom-3 left-[1.15rem] top-3 w-px bg-gradient-to-b from-[#e8a8b2] via-[#c97886]/50 to-[#e8a8b2]/20"
              aria-hidden
            />
            {TIMELINE.map((item) => (
              <li key={item.step} className="relative mb-10 last:mb-0">
                <span
                  className="absolute left-[1.15rem] top-2 z-10 flex h-3 w-3 -translate-x-1/2 rotate-45 border border-[#c97886] bg-[#faf6f4]"
                  aria-hidden
                />
                <div className="pl-12">
                  <p className="font-display text-xs tracking-[0.32em] text-[#c97886]">
                    {item.step}
                  </p>
                  <h3 className="mt-2 font-display text-2xl text-[#6e5656]">
                    {item.title}
                  </h3>
                  <p className="mt-3 font-body text-sm leading-relaxed text-[#6e5656]/65 sm:text-base">
                    {item.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <ol className="relative hidden lg:grid lg:grid-cols-5 lg:gap-6">
            <span
              className="absolute left-[8%] right-[8%] top-[1.15rem] h-px bg-gradient-to-r from-[#e8a8b2]/30 via-[#c97886]/55 to-[#e8a8b2]/30"
              aria-hidden
            />
            {TIMELINE.map((item) => (
              <li key={item.step} className="relative px-2 text-center">
                <span
                  className="relative z-10 mx-auto flex h-3 w-3 rotate-45 border border-[#c97886] bg-[#faf6f4]"
                  aria-hidden
                />
                <p className="mt-6 font-display text-xs tracking-[0.32em] text-[#c97886]">
                  {item.step}
                </p>
                <h3 className="mt-2 font-display text-2xl text-[#6e5656]">
                  {item.title}
                </h3>
                <p className="mt-3 font-body text-sm leading-relaxed text-[#6e5656]/65">
                  {item.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="relative bg-[#f4ebe8] py-20 sm:py-24">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#faf6f4] to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#faf6f4] to-transparent"
          aria-hidden
        />
        <SectionRule />
        <div className="relative mx-auto mt-10 max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center sm:mb-12">
            <p className="font-display text-2xl font-bold tracking-[0.28em] text-[#c97886] uppercase">
              Les bienfaits
            </p>
            <h2 className="mt-2 font-display text-2xl font-medium text-[#6e5656] sm:text-2xl">
              Head Spa Japonais
            </h2>
            <p className="mx-auto mt-4 max-w-xl font-body text-base text-[#6e5656]/65">
              Un soin pour la tête, qui fait du bien au corps et à l’esprit.
            </p>
          </div>
          <div className="mx-auto flex max-w-5xl flex-wrap items-start justify-center gap-x-8 gap-y-12">
            {BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex w-full max-w-[280px] flex-col items-center text-center sm:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.35rem)]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e8a8b2]/70 text-[#c97886]">
                    <Icon className="h-5 w-5" aria-hidden />
                  </div>
                  <h3 className="mt-4 font-display text-2xl text-[#6e5656]">
                    {item.title}
                  </h3>
                  <div className="mt-3 h-px w-10 bg-[#e8a8b2]/70" />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#faf6f4] px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <SectionRule />
        <div className="mt-10">
          <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[2rem]">
            <div className="absolute inset-0 bg-[#6e5656]" />
            <div
              className="absolute inset-0 opacity-40"
              style={{
                background:
                  "radial-gradient(ellipse 80% 80% at 80% 20%, rgba(232,168,178,0.55), transparent 55%), radial-gradient(ellipse 60% 60% at 10% 90%, rgba(240,207,207,0.35), transparent 50%)",
              }}
            />
            <div className="relative px-6 py-16 text-center sm:px-12 sm:py-20">
              <p className="font-display text-xs tracking-[0.3em] text-[#f8d5da] uppercase">
                À vous de vivre le rituel
              </p>
              <h2 className="mt-3 font-display text-3xl font-medium text-white sm:text-4xl md:text-5xl">
                Envie d’essayer le Head Spa ?
              </h2>
              <p className="mx-auto mt-4 max-w-lg font-body text-base text-white/70 sm:text-lg">
                Découvrez les soins, ou réservez directement votre moment de
                douceur.
              </p>
              <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center rounded-full bg-white px-10 py-4 font-body text-sm font-semibold tracking-wide text-[#6e5656] shadow-lg transition-all hover:scale-105 hover:shadow-xl"
                >
                  Réserver un soin
                </Link>
                <Link
                  to="/services"
                  className="inline-flex items-center justify-center rounded-full border border-white/50 px-10 py-4 font-body text-sm font-semibold tracking-wide text-white transition-all hover:bg-white/10"
                >
                  Voir les soins
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default OriginHeadSpa;
