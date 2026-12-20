import parse, { domToReact, Element, type DOMNode } from "html-react-parser";

export function SiteFooter({ markup }: { markup: string }) {
  return parse(markup, {
    replace(node) {
      if (!(node instanceof Element) || node.name !== "small") return;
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
