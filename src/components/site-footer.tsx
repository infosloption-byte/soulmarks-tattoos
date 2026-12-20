import parse, { domToReact, Element, type DOMNode } from "html-react-parser";

export function SiteFooter({ markup }: { markup: string }) {
  return parse(markup, {
    replace(node) {
      if (!(node instanceof Element) || node.name !== "p") return;
      const column = node.parent;
      const grid = column?.parent;
      if (!(grid instanceof Element) || !grid.attribs.class?.split(/\s+/).includes("footer-grid")) return;

      return (
        <p>
          {domToReact(node.children as DOMNode[])}
          <br />
          <small>
            Developed by <a href="https://ycusriya.online/" style={{ textDecoration: "underline" }}>sriya</a>
          </small>
        </p>
      );
    },
  });
}
