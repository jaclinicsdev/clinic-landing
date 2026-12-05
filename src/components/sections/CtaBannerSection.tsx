"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Phone } from "lucide-react";
import { CONTACT_CONFIG } from "@/lib/constants";
import { BRAND } from "@/lib/brand";
import { LazyCrossCanvas } from "@/components/three/LazyCrossCanvas";
import type { CrossSceneState } from "@/components/three/crossScene";
import { gsap } from "@/lib/gsap";

export function CtaBannerSection() {
  const bannerRef = useRef<HTMLDivElement>(null);
  // Começa espalhado; a rolagem junta as partículas na cruz.
  const sceneState = useRef<CrossSceneState>({ progress: 1 });

  useEffect(() => {
    const banner = bannerRef.current;
    if (!banner) return;
    const state = sceneState.current;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        state,
        { progress: 1 },
        {
          progress: 0,
          ease: "none",
          scrollTrigger: { trigger: banner, start: "top bottom", end: "center 55%", scrub: 0.8 },
        },
      );
    });
    mm.add("(prefers-reduced-motion: reduce)", () => {
      state.progress = 0;
    });
    return () => mm.revert();
  }, []);

  return (
    <section className="py-12 md:py-16 lg:py-20 bg-ja-surface relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          ref={bannerRef}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="bg-ja-brand rounded-2xl p-8 sm:p-14 text-white relative overflow-hidden text-center max-w-5xl mx-auto"
        >
          <div className="absolute inset-0 bg-grid-pattern-dark opacity-40 pointer-events-none" />
          <div className="absolute inset-0 pointer-events-none opacity-60">
            <LazyCrossCanvas stateRef={sceneState} layout="banner" className="w-full h-full block" />
          </div>
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,rgba(13,59,68,0.55),transparent_70%)]" />
          <div className="relative z-10 max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/8 text-white/75 text-xs font-medium border border-white/12">
              Comece a transformar sua clínica hoje mesmo
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight">
              Pronto para ter uma clínica mais organizada, lucrativa e sem faltas?
            </h2>

            <p className="text-sm sm:text-base text-white/70 max-w-2xl mx-auto leading-relaxed">
              Escolha o plano, teste 7 dias sem cartão ou assine agora. O acesso chega por e-mail.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="#planos"
                className="w-full sm:w-auto min-h-11 px-7 rounded-xl bg-ja-teal hover:bg-ja-teal-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Ver planos e assinar</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href={CONTACT_CONFIG.getWhatsAppUrl(
                  `Olá, gostaria de tirar dúvidas sobre a ${BRAND.name}`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-11 px-7 rounded-xl border border-white/25 hover:border-white/50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>Tirar dúvidas no WhatsApp</span>
              </a>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs text-white/60 font-medium">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-white/70" />
                Teste grátis por 7 dias
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-white/70" />
                Sem necessidade de cartão de crédito
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-white/70" />
                Migração de dados 100% gratuita
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
