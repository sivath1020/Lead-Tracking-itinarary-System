type Block = { element: HTMLElement; schedule?: HTMLTableElement };

function sliceContents(root: HTMLElement, offset: number, keepStart: boolean) {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let length = 0;
  let node = walker.nextNode();
  while (node && length + (node.textContent?.length ?? 0) < offset) {
    length += node.textContent?.length ?? 0;
    node = walker.nextNode();
  }
  if (!node) throw new Error("Unable to split an itinerary section.");
  const range = root.ownerDocument.createRange();
  range.selectNodeContents(root);
  if (keepStart) range.setEnd(node, offset - length);
  else range.setStart(node, offset - length);
  const piece = root.cloneNode(false) as HTMLElement;
  piece.append(range.cloneContents());
  return piece;
}

export function paginateItinerary(source: HTMLElement, target: HTMLElement) {
  target.replaceChildren();
  for (const front of Array.from(source.querySelectorAll<HTMLElement>(".itinerary-brochure-front"))) {
    target.append(front.cloneNode(true));
  }
  const letterhead = source.querySelector<HTMLElement>(".itinerary-letterhead");
  const body = source.querySelector<HTMLElement>(".itinerary-document-body");
  const footer = body?.querySelector<HTMLElement>(".itinerary-footer");
  if (!letterhead || !body || !footer) throw new Error("The itinerary document is incomplete.");

  const blocks: Block[] = [];
  for (const child of Array.from(body.children)) {
    if (!(child instanceof HTMLElement) || child === footer) continue;
    if (child instanceof HTMLTableElement && child.classList.contains("itinerary-schedule")) {
      for (const row of Array.from(child.tBodies[0].rows)) blocks.push({ element: row, schedule: child });
    } else if (child.classList.contains("itinerary-days-list")) {
      for (const dayEl of Array.from(child.children)) {
        if (dayEl instanceof HTMLElement) blocks.push({ element: dayEl });
      }
    } else {
      blocks.push({ element: child });
    }
  }

  let sheet: HTMLElement;
  let flow!: HTMLElement;
  let schedule: HTMLTableElement | null = null;
  let footerReserve = 0;
  let contentCount = 0;

  function newPage() {
    sheet = target.ownerDocument.createElement("article");
    sheet.className = "itinerary-paper itinerary-sheet";
    flow = target.ownerDocument.createElement("div");
    flow.className = "itinerary-document-body";
    sheet.append(letterhead!.cloneNode(true), flow);
    target.append(sheet);
    schedule = null;
    contentCount = 0;
  }

  function fits() {
    return flow.getBoundingClientRect().bottom + footerReserve <=
      sheet.getBoundingClientRect().bottom - parseFloat(getComputedStyle(sheet).paddingBottom) - 1;
  }

  function add(block: Block) {
    const item = block.element.cloneNode(true) as HTMLElement;
    if (!block.schedule) {
      flow.append(item);
      if (!fits()) { item.remove(); return false; }
      schedule = null;
    } else {
      const current = schedule ?? block.schedule.cloneNode(false) as HTMLTableElement;
      const isNew = !schedule;
      if (isNew) {
        for (const child of Array.from(block.schedule.children)) {
          current.append(child.cloneNode(child.tagName !== "TBODY"));
        }
        flow.append(current);
      }
      current.tBodies[0].append(item);
      if (!fits()) {
        item.remove();
        if (isNew) current.remove();
        return false;
      }
      schedule = current;
    }
    contentCount += 1;
    return true;
  }

  newPage();
  const finalFooter = footer.cloneNode(true) as HTMLElement;
  sheet!.append(finalFooter);
  footerReserve = finalFooter.getBoundingClientRect().height + 12;
  finalFooter.remove();

  for (const block of blocks) {
    let remaining = block;
    while (!add(remaining)) {
      if (contentCount) {
        newPage();
        continue;
      }

      // An exceptionally long day or section can continue on the next sheet.
      const content = remaining.schedule ? remaining.element.lastElementChild as HTMLElement : remaining.element;
      const text = content.textContent ?? "";
      const boundaries = [ ...text.matchAll(/\s+/gu) ].map((match) => match.index + match[0].length).filter((offset) => offset < text.length);
      const offsets = boundaries.length ? boundaries : Array.from({ length: text.length - 1 }, (_, index) => index + 1);
      const wrap = (piece: HTMLElement): Block => {
        if (!remaining.schedule) return { element: piece };
        const row = remaining.element.cloneNode(false) as HTMLElement;
        row.append(remaining.element.firstElementChild!.cloneNode(true), piece);
        return { element: row, schedule: remaining.schedule };
      };
      let low = 0;
      let high = offsets.length - 1;
      let best = -1;
      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const probe = wrap(sliceContents(content, offsets[mid], true));
        if (add(probe)) {
          best = mid;
          low = mid + 1;
          flow.replaceChildren();
          schedule = null;
          contentCount = 0;
        } else {
          high = mid - 1;
        }
      }
      if (best < 0) throw new Error("An itinerary section is too large to fit on a page.");
      const offset = offsets[best];
      add(wrap(sliceContents(content, offset, true)));
      remaining = wrap(sliceContents(content, offset, false));
      newPage();
    }
  }
  sheet!.append(finalFooter);
  for (const back of Array.from(source.querySelectorAll<HTMLElement>(".itinerary-brochure-back"))) {
    target.append(back.cloneNode(true));
  }
}
