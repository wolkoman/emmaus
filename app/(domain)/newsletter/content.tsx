import { Heading, Hr, Img, Link, Text, render } from "@react-email/components";
import { parse, HTMLElement, NodeType, type Node } from "node-html-parser";
import sanitize from "sanitize-html";
import * as React from "react";
import type { ReactNode } from "react";
import { EmailLayout } from "@/emails/components/layout";
import { NewsletterEvents } from "@/emails/components/newsletter-events";
import * as styles from "@/emails/styles";

export class ContentError extends Error {}

export function starter(title: string) {
  return `<h1 data-subtitle="Pfarre Emmaus am Wienerberg">${escape(title)}</h1>

<p>Liebe Pfarrgemeinde!</p>

<p>[Einstieg zum Anlass]</p>

<hr>
<h2>[Überschrift]</h2>
<p>[Beitrag]</p>

<hr>
<p>Herzliche Grüße vom Wienerberg<br>
<strong>Ihre Pfarre Emmaus am Wienerberg</strong></p>`;
}

function escape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Convert our existing templates to the small editorial vocabulary, omitting
// the email-specific layout tables, inline CSS, logo and unsubscribe footer.
export function extractContent(html: string) {
  const doc = parse(html);
  const header = doc.querySelector(".mail-header")!;
  const image = header.getAttribute("style")?.match(/url\("([^"]+)"\)/)?.[1];
  const title = header.querySelector("h1")!.text;
  const subtitle = header.querySelector("p")!.text;
  const lines = [
    `<h1 data-subtitle="${escape(subtitle)}"${image ? ' data-image="' + escape(image) + '"' : ""}>${escape(title)}</h1>`,
  ];
  function visit(el: HTMLElement) {
    if (el.classList.contains("events")) {
      let date = "";
      const rows = el.querySelectorAll("tr").map((row) => {
        const cells = row.querySelectorAll("td");
        date = cells[0].text || date;
        const values = [
          date,
          cells[1].text,
          ...elements(cells[2]).map((c) => c.text),
        ];
        return (
          "  <tr>" +
          values.map((x) => "<td>" + escape(x) + "</td>").join("") +
          "</tr>"
        );
      });
      lines.push(["<table>", ...rows, "</table>"].join("\n"));
    } else if (
      el.classList.contains("mail-article") ||
      [
        "p",
        "h2",
        "hr",
        "a",
        "ol",
        "ul",
        "img",
        "strong",
        "em",
        "u",
        "br",
      ].includes(el.rawTagName)
    ) {
      const part = sanitize(
        el.classList.contains("mail-article") ? el.innerHTML : el.outerHTML,
        {
          allowedTags: [
            "p",
            "h2",
            "hr",
            "strong",
            "em",
            "b",
            "i",
            "br",
            "a",
            "ul",
            "ol",
            "li",
            "img",
            "u",
          ],
          allowedAttributes: { a: ["href"], img: ["src", "alt"] },
        },
      );
      if (part)
        lines.push(
          el.rawTagName === "a" || !part.startsWith("<")
            ? "<p>" + part + "</p>"
            : part,
        );
    } else
      el.childNodes.forEach((n) => {
        if (n instanceof HTMLElement) visit(n);
      });
  }
  visit(doc.querySelector(".letter")!);
  return lines.join("\n\n");
}

export function archivedContent(
  id: string,
  detail: { html: string; links: { url: string }[] },
) {
  const clean = detail.html.replace(
    /href="https:\/\/www\.emmaus\.wien\/newsletter\/klick\/([a-f0-9]+)\/(\d+)"/g,
    (_, campaign, position) => {
      const target = campaign === id && detail.links[Number(position)]?.url;
      return target ? 'href="' + escape(target) + '"' : "";
    },
  );
  return extractContent(clean);
}

function url(value: string | undefined, image = false) {
  if (!image && value && /^mailto:[^\s@?]+@[^\s@?]+$/.test(value)) return value;
  if (
    !value ||
    !/^https:\/\//.test(value) ||
    /[\s"'()<>\\]/.test(value) ||
    !URL.canParse(value)
  )
    throw new ContentError("Bitte vollständige HTTPS-Adressen verwenden.");
  const dest = new URL(value);
  if (
    dest.username ||
    dest.password ||
    dest.pathname.startsWith("/newsletter/")
  )
    throw new ContentError(
      "Bitte direkte Zieladressen ohne Verwaltungs- oder Trackinglinks verwenden.",
    );
  if (
    image &&
    ![
      "emmaus.wien",
      "www.emmaus.wien",
      "db.emmaus.wien",
      "api.emmaus.wien",
      "images.unsplash.com",
    ].includes(dest.hostname)
  )
    throw new ContentError(
      "Fotos bitte von Emmaus oder images.unsplash.com einbinden.",
    );
  return dest.href;
}

function elements(parent: HTMLElement) {
  return parent.childNodes
    .filter((n) => n.nodeType !== NodeType.TEXT_NODE || n.text.trim())
    .map((n) => {
      if (!(n instanceof HTMLElement))
        throw new ContentError("Freien Text bitte in <p>…</p> setzen.");
      return n;
    });
}
function events(table: HTMLElement) {
  const rows = elements(table).flatMap((el) =>
    el.rawTagName === "tbody" ? elements(el) : [el],
  );
  if (!rows.length) throw new ContentError("Die Termintabelle ist leer.");
  return rows.map((row, index) => {
    const cells = elements(row);
    const [date, time, summary, description] = cells.map((c) => c.text.trim());
    if (
      row.rawTagName !== "tr" ||
      cells.some(
        (c) =>
          c.rawTagName !== "td" ||
          c.childNodes.some((n) => n instanceof HTMLElement),
      ) ||
      !date ||
      !time ||
      !summary ||
      cells.length > 4
    )
      throw new ContentError(
        "Termin " +
          (index + 1) +
          ": Datum, Uhrzeit, Titel und optional Beschreibung als Text in je einer <td>-Zelle eintragen.",
      );
    return { date, time, summary, description };
  });
}

// Rebuild nodes from validated values. No pasted markup or attributes are
// passed through to the iframe, SMTP message or CSS.
function inline(node: Node, key: number, depth = 0): ReactNode {
  if (depth > 10)
    throw new ContentError(
      "Bitte weniger HTML-Elemente ineinander verschachteln.",
    );
  if (!(node instanceof HTMLElement)) return node.text;
  const children = node.childNodes.map((n, i) => inline(n, i, depth + 1));
  switch (node.rawTagName) {
    case "b":
    case "strong":
      return <strong key={key}>{children}</strong>;
    case "i":
    case "em":
      return <em key={key}>{children}</em>;
    case "u":
      return <u key={key}>{children}</u>;
    case "br":
      return <br key={key} />;
    case "a":
      return (
        <Link
          key={key}
          href={url(node.getAttribute("href"))}
          style={styles.link}
        >
          {children}
        </Link>
      );
    case "li":
      return <li key={key}>{children}</li>;
    case "ul":
    case "ol": {
      const List = node.rawTagName;
      return (
        <List key={key} style={styles.articleBody}>
          {children}
        </List>
      );
    }
    case "img":
      return (
        <Img
          key={key}
          style={{ width: "100%", height: "auto" }}
          alt={node.getAttribute("alt") || ""}
          src={url(node.getAttribute("src"), true)}
        />
      );
    default:
      throw new ContentError(
        "Nicht unterstützt: <" +
          node.rawTagName +
          ">. Bitte die Vorlage beachten.",
      );
  }
}

export async function renderContent(content: string, preview: string) {
  if (typeof content !== "string" || content.length > 50000)
    throw new ContentError(
      "Der Inhalt darf höchstens 50.000 Zeichen lang sein.",
    );
  const [head, ...body] = elements(parse(content, { lowerCaseTagName: true }));
  if (
    head?.rawTagName !== "h1" ||
    head.childNodes.some((n) => n instanceof HTMLElement) ||
    !head.text.trim() ||
    !body.length
  )
    throw new ContentError(
      "Bitte mit einer <h1>Überschrift</h1> beginnen und Inhalt ergänzen.",
    );
  for (const el of [head, ...body]) {
    for (const node of [el, ...el.querySelectorAll("*")]) {
      const allowed =
        node === head
          ? ["data-subtitle", "data-image"]
          : node.rawTagName === "a"
            ? ["href"]
            : node.rawTagName === "img"
              ? ["src", "alt"]
              : [];
      for (const attr of Object.keys(node.attributes))
        if (!allowed.includes(attr))
          throw new ContentError(
            "Attribut „" +
              attr +
              "“ in <" +
              node.rawTagName +
              "> ist nicht erlaubt.",
          );
    }
  }
  const image = head.getAttribute("data-image");
  return render(
    <EmailLayout
      newsletter
      preview={preview}
      header={{
        title: head.text.trim(),
        subtitle:
          head.getAttribute("data-subtitle") || "Pfarre Emmaus am Wienerberg",
        backgroundImage: image ? url(image, true) : undefined,
      }}
    >
      {body.map((el, index) => {
        switch (el.rawTagName) {
          case "hr":
            return <Hr key={index} style={styles.divider} />;
          case "table":
            return <NewsletterEvents key={index} events={events(el)} />;
          case "h2":
            return (
              <Heading
                key={index}
                as="h2"
                style={{
                  ...styles.articleTitle,
                  fontSize: "18px",
                  lineHeight: "22px",
                }}
              >
                {el.childNodes.map((n, i) => inline(n, i))}
              </Heading>
            );
          case "p":
            return (
              <Text
                key={index}
                className="mail-copy"
                style={index === 0 ? styles.greeting : styles.paragraph}
              >
                {el.childNodes.map((n, i) => inline(n, i))}
              </Text>
            );
          default:
            return inline(el, index);
        }
      })}
    </EmailLayout>,
  );
}
