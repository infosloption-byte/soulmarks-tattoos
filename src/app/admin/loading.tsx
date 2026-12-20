import styles from "./admin.module.css";
export default function Loading(){return <div className={styles.adminLoading} role="status" aria-live="polite"><span className={styles.brandMark}>S</span><span className={styles.loadingRing} aria-hidden="true"/><strong>SOULMARKS</strong><span>Loading workspace…</span></div>}
