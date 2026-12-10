import {
  Activity,
  Droplets,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

import { calculateGlucoseStats } from "../utils/glucoseAnalytics";

function GlucoseStats({ readings }) {
  const stats = calculateGlucoseStats(readings);

  const cards = [
    {
      title: "Total Readings",
      value: stats.total,
      unit: "records",
      icon: Activity,
    },
    {
      title: "Latest Reading",
      value: stats.latest,
      unit: "mg/dL",
      icon: Droplets,
    },
    {
      title: "Average Glucose",
      value: stats.average,
      unit: "mg/dL",
      icon: TrendingUp,
    },
    {
      title: "Highest Glucose",
      value: stats.highest,
      unit: "mg/dL",
      icon: ArrowUpRight,
    },
    {
      title: "Lowest Glucose",
      value: stats.lowest,
      unit: "mg/dL",
      icon: ArrowDownRight,
    },
  ];

  return (
    <section>
      <h2 className="text-lg font-semibold text-app-text mb-4">
        Glucose Overview
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="bg-white rounded-2xl border border-app-border p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="bg-primary-light text-primary-dark p-3 rounded-xl">
                  <Icon size={22} />
                </div>
              </div>

              <p className="text-sm font-medium text-app-muted">{card.title}</p>

              <div className="flex items-baseline flex-wrap gap-1 mt-2">
                <span className="text-2xl font-bold text-app-text">
                  {card.value ?? "—"}
                </span>

                {card.value !== null && (
                  <span className="text-xs text-app-muted">{card.unit}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default GlucoseStats;
