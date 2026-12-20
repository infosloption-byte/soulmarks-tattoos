import parse, { domToReact, Element, type DOMNode } from "html-react-parser";

export function SiteFooter({ markup }: { markup: string }) {
  return parse(markup, {
    replace(node) {
      if (!(node instanceof Element)) return;
      if (node.name === "a" && node.attribs.href === "#top") return <>
        <a href="/contact/#site-data">Site data</a>
        <a href="#top">Back to top ↑</a>
      </>;
      if (node.name !== "small") return;
      const parent = node.parent;
      if (!(parent instanceof Element) || !parent.attribs.class?.split(/\s+/).includes("footer-bottom")) return;

      return (
        <small>
          {domToReact(node.children as DOMNode[])}
          {" "}
          Developed By <a href="https://ycusriya.online/" style={{ textDecoration: "underline" }}>Sriya</a>
        </small>
      );
    },
  });
}
