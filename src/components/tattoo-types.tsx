import { type CSSProperties } from "react";
import { tattooTypes } from "@/lib/portfolio/tattoo-types";
import styles from "./tattoo-types.module.css";

export function TattooTypes() {
  return <section className={`wrap section ${styles.section}`} aria-labelledby="tattoo-types-title">
    <div className="secthead">
      <div>
        <div className="eyebrow">04 / Tattoo styles</div>
        <h2 className="inline-title" id="tattoo-types-title">Tattoo <em>types.</em></h2>
      </div>
      <p>Explore tattoo styles through sample designs, from fine line and bold blackwork to Japanese and watercolour.</p>
    </div>
    <ul className={styles.grid}>
      {tattooTypes.map(([slug, label], index) => <li key={slug} className={styles.card}
        style={{"--reveal-delay": `${index * 28}ms`} as CSSProperties}>
        <div className={styles.flash}>
          <img src={`/assets/tattoo-types/${slug}.webp`} alt="" width={256} height={256} loading="lazy" decoding="async"/>
        </div>
        <span>{label}</span>
      </li>)}
    </ul>
  </section>;
}
