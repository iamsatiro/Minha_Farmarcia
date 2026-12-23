import { AlertTriangle } from "lucide-react";

interface ClinicalDisclaimerProps {
  profileIsPet?: boolean;
  className?: string;
}

export function ClinicalDisclaimer({
  profileIsPet = false,
  className = "",
}: ClinicalDisclaimerProps) {
  return (
    <div
      role="note"
      className={`flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 ${className}`}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
      <p className="leading-relaxed">
        <strong>Aviso de isenção clínica:</strong> O Minha Farmácia realiza
        apenas organização doméstica e cálculos matemáticos. Qualquer alteração
        de medicamento, dosagem ou substituição por genérico/similar depende de
        orientação médica ou farmacêutica
        {profileIsPet ? " (e médico-veterinária para itens Pet)" : ""}.
      </p>
    </div>
  );
}
