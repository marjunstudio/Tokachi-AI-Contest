import hero from "../assets/aosagi/hero.png";
import directory from "../assets/aosagi/directory.png";
import menu from "../assets/aosagi/menu.png";
import styles from "./AosagiHeading.module.css";

const HEADINGS = {
  hero: { image: hero, text: "十勝の温泉を探す" },
  directory: { image: directory, text: "温泉一覧" },
  menu: { image: menu, text: "あおさぎ" }
};

// The font license permits images of these headings for web use.
export function AosagiHeading({ name }: { name: keyof typeof HEADINGS }) {
  const { image, text } = HEADINGS[name];

  return (
    <>
      <span className={styles.text}>{text}</span>
      <img className={styles.image} src={image} alt={text} />
    </>
  );
}
