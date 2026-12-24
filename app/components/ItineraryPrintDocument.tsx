import {
  formatDayActivitySentence,
  getDayCruiseSentence,
  formatQuotationMoney,
  getDayHotelAllocations,
  getDayHotelSentence,
  getDayHotelStay,
  getDayTransportSentence,
  getQuotationPricing,
  getItineraryBankDetails,
  getCoverTextHex,
  splitDayNotes,
  type ItineraryFormState,
} from "@/app/lib/itinerary";

export const itineraryPaperStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Albert+Sans:wght@400;500;600;700;800&family=Righteous&display=swap');
  .itinerary-brochure-root { width: 100%; max-width: 794px; margin: 0 auto; background: #ffffff; font-family: Arial, Helvetica, sans-serif; overflow: hidden; }
  .itinerary-brochure-root * { box-sizing: border-box; }

  .itinerary-preview-pages { width: 100%; max-width: 794px; margin: 0 auto; overflow: hidden; }

  /* Full-bleed Brochure Pages (Cover, Who We Are, Feedback, Closing) */
  .itinerary-brochure-page {
    position: relative;
    width: 100%;
    max-width: 794px;
    height: 1122px;
    min-height: 1122px;
    max-height: 1122px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    page-break-after: always;
    break-after: page;
    page-break-inside: avoid;
    break-inside: avoid;
    margin-bottom: 16px;
  }

  /* Page 1: Cover */
  .itinerary-cover-page {
    background: linear-gradient(155deg, #040d21 0%, #0a2458 48%, #103d85 100%);
    color: #ffffff;
  }
  .itinerary-cover-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    z-index: 0;
  }
  .itinerary-cover-top { padding: 155px 44px 8px; position: relative; z-index: 2; }
  .itinerary-cover-dark-text .itinerary-cover-dest,
  .itinerary-cover-dark-text .itinerary-cover-sub,
  .itinerary-cover-dark-text .itinerary-cover-duration {
    color: #081F3A;
  }
  .itinerary-cover-logo {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 3;
    display: block;
    width: 310px;
    height: auto;
    object-fit: contain;
    pointer-events: none;
  }
  .itinerary-cover-dest {
    margin: 6px 0 6px;
    font-family: "Righteous", "Arial Narrow", Arial, sans-serif;
    font-size: 56px;
    font-weight: 400;
    line-height: 0.96;
    letter-spacing: 0.03em;
    text-transform: uppercase;
    color: #ffffff;
    word-break: break-word;
  }
  .itinerary-cover-sub {
    margin: 0 0 18px;
    font-family: "Albert Sans", "Segoe UI", Arial, Helvetica, sans-serif;
    font-size: 18px;
    font-weight: 500;
    line-height: 1.65;
    color: #f8fafc;
    max-width: 540px;
  }
  .itinerary-cover-duration {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    margin-top: 4px;
    font-family: "Albert Sans", "Arial Narrow", Arial, sans-serif;
    color: #ffffff;
    text-transform: uppercase;
  }
  .itinerary-cover-dur-num { font-size: 38px; font-weight: 700; line-height: 1; }
  .itinerary-cover-dur-unit { font-size: 24px; font-weight: 600; letter-spacing: 0.04em; }
  .itinerary-cover-meta {
    margin-top: 14px;
    font-size: 12.5px;
    line-height: 1.6;
    color: #f1f5f9;
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.5);
  }
  .itinerary-cover-meta strong { color: #fde047; }
  .itinerary-cover-skyline {
    position: relative;
    z-index: 1;
    margin-top: auto;
    width: 100%;
    padding-top: 24px;
  }
  .itinerary-cover-summary-wrap {
    position: relative;
    z-index: 3;
    width: 100%;
    display: flex;
    justify-content: flex-start;
    padding: 10px 32px 6px 10px;
  }
  .itinerary-ticket-card {
    position: relative;
    width: 390px;
    aspect-ratio: 1086 / 1448;
    font-family: "Albert Sans", "Segoe UI", Arial, Helvetica, sans-serif;
    color: #0f172a;
    filter: drop-shadow(0 12px 24px rgba(8, 31, 58, 0.32));
  }
  .itinerary-ticket-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
    pointer-events: none;
  }
  .itinerary-ticket-slot {
    position: absolute;
    z-index: 2;
    overflow: hidden;
  }
  .itinerary-ticket-top-title {
    left: 20%;
    top: 3.4%;
    width: 44%;
    height: 10.5%;
    display: flex;
    align-items: center;
    font-size: 18px;
    font-weight: 900;
    letter-spacing: 0.02em;
    color: #0f172a;
  }
  .itinerary-ticket-pill {
    left: 68.5%;
    top: 6.2%;
    width: 21.5%;
    height: 4.5%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.04em;
    color: #0f172a;
    text-transform: uppercase;
  }
  .itinerary-ticket-trip-to {
    left: 21.5%;
    top: 14.3%;
    width: 67%;
    height: 14.8%;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .itinerary-ticket-label {
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #334155;
    line-height: 1.15;
  }
  .itinerary-ticket-value {
    font-size: 14px;
    font-weight: 800;
    color: #0f172a;
    line-height: 1.18;
    white-space: normal;
    word-break: break-word;
  }
  .itinerary-ticket-trip-to .itinerary-ticket-value {
    font-size: 18px;
    margin-top: 2px;
  }
  .itinerary-ticket-cell {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 0 7px;
  }
  .itinerary-ticket-status-badge {
    display: inline-block;
    width: fit-content;
    margin-top: 2px;
    padding: 1px 6px;
    border: 1px solid #0f172a;
    border-radius: 3px;
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 0.03em;
    color: #0f172a;
    text-transform: uppercase;
  }
  .itinerary-ticket-band {
    left: 9.5%;
    top: 64.6%;
    width: 81%;
    height: 8.8%;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .itinerary-ticket-band-title {
    font-size: 18px;
    font-weight: 900;
    color: #0f172a;
    line-height: 1.05;
  }
  .itinerary-ticket-band-sub {
    font-size: 11.5px;
    font-style: italic;
    font-weight: 700;
    color: #1e293b;
    line-height: 1.15;
  }
  .itinerary-ticket-stub-lines {
    left: 9.5%;
    top: 74.2%;
    width: 81%;
    height: 16%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    font-size: 11.2px;
    line-height: 1.32;
    color: #0f172a;
  }
  .itinerary-ticket-stub-lines p {
    margin: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .itinerary-cover-trust {
    position: relative;
    z-index: 3;
    margin-top: auto;
    width: 100%;
    display: flex;
    justify-content: center;
    padding: 0 24px 12px;
  }
  .itinerary-cover-trust-stamp {
    display: block;
    width: 340px;
    max-width: 100%;
    height: auto;
    margin: 0 auto;
    object-fit: contain;
    filter: drop-shadow(0 6px 18px rgba(0, 0, 0, 0.28));
  }

  /* Page 2: Who We Are (Postcard / Stamp Template) */
  .itinerary-who-page {
    position: relative;
    background: #f8f5ef;
    color: #0f172a;
    font-family: "Albert Sans", "Segoe UI", Arial, Helvetica, sans-serif;
    padding: 0;
    overflow: hidden;
  }
  .itinerary-who-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: fill;
    z-index: 0;
    pointer-events: none;
  }
  .itinerary-who-slot {
    position: absolute;
    z-index: 2;
  }
  .itinerary-who-logo-wrap {
    top: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    pointer-events: none;
  }
  .itinerary-who-logo-wrap img {
    width: 235px;
    height: auto;
    object-fit: contain;
  }
  .itinerary-who-hero {
    top: 10.2%;
    left: 8%;
    right: 8%;
    text-align: center;
  }
  .itinerary-who-title {
    margin: 0;
    font-family: Impact, "Arial Narrow", "Oswald", sans-serif;
    font-size: 68px;
    font-weight: 900;
    line-height: 0.95;
    letter-spacing: 0.03em;
    color: #082347;
    text-transform: uppercase;
  }
  .itinerary-who-subtitle {
    margin: 7px 0 0;
    font-size: 14.5px;
    font-weight: 600;
    letter-spacing: 0.08em;
    color: #1e293b;
    text-transform: uppercase;
  }
  .itinerary-who-copy {
    top: 21.2%;
    bottom: 49.0%;
    left: 11%;
    right: 11%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
    font-size: 15.5px;
    line-height: 1.66;
    color: #1e293b;
  }
  .itinerary-who-copy p {
    margin: 0;
    text-indent: 28px;
  }
  .itinerary-who-signoff {
    margin-top: 4px;
  }
  .itinerary-who-signoff-lead {
    margin: 0 0 2px;
    font-style: italic;
    font-size: 14.5px;
    color: #334155;
  }
  .itinerary-who-signoff-team {
    margin: 0;
    font-size: 15.5px;
    font-weight: 800;
    color: #0f172a;
  }
  .itinerary-who-cv-heading {
    top: 53.7%;
    left: 9.5%;
    font-size: 14.5px;
    font-weight: 800;
    letter-spacing: 0.04em;
    color: #082347;
    text-transform: uppercase;
  }
  .itinerary-who-cv-card-1 {
    top: 59.3%;
    left: 8.6%;
    width: 10.6%;
    height: 7.4%;
    transform: rotate(-3deg);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    text-align: center;
  }
  .itinerary-who-cv-card-1 img {
    height: 18px;
    width: auto;
    object-fit: contain;
  }
  .itinerary-who-cv-card-1 span {
    font-size: 9.5px;
    font-weight: 800;
    line-height: 1.05;
    color: #082347;
  }
  .itinerary-who-cv-labels {
    top: 64.8%;
    left: 20.5%;
    right: 6.8%;
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 4px;
    text-align: center;
    color: #ffffff;
    font-size: 9.5px;
    font-weight: 700;
    line-height: 1.08;
  }
  .itinerary-who-features-title {
    top: 74.6%;
    left: 0;
    right: 0;
    margin: 0;
    text-align: center;
    font-family: "Brush Script MT", "Segoe Script", Georgia, serif;
    font-style: italic;
    font-size: 24px;
    font-weight: 700;
    color: #082347;
    line-height: 1.1;
  }
  .itinerary-who-features-labels {
    top: 85.0%;
    left: 2.5%;
    right: 2.5%;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    text-align: center;
    color: #1e293b;
    font-size: 9.8px;
    font-weight: 600;
    line-height: 1.18;
  }
  .itinerary-who-stats {
    top: 89.8%;
    left: 4%;
    right: 4%;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: center;
    color: #ffffff;
  }
  .itinerary-who-stat {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 0 8px;
  }
  .itinerary-who-stat-num {
    font-family: Impact, "Arial Narrow", "Oswald", sans-serif;
    font-size: 32px;
    font-weight: 900;
    line-height: 0.95;
    color: #ffffff;
  }
  .itinerary-who-stat-num span {
    color: #f58220;
  }
  .itinerary-who-stat-label {
    font-size: 9.5px;
    font-weight: 700;
    line-height: 1.2;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: #f8fafc;
  }
  .itinerary-who-pills {
    top: 95.6%;
    left: 0;
    right: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    font-size: 9.2px;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .itinerary-who-pill-sep {
    width: 1px;
    height: 10px;
    background: #94a3b8;
  }
  .itinerary-who-stamp {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    pointer-events: none;
    font-family: "Albert Sans", Arial, sans-serif;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }
  .itinerary-who-stamp-1 {
    left: 0.6%;
    top: 70.8%;
    width: 14.2%;
    height: 6.8%;
    transform: rotate(-10deg);
    color: rgba(112, 92, 74, 0.72);
  }
  .itinerary-who-stamp-2 {
    left: 88.2%;
    top: 50.4%;
    width: 12.5%;
    height: 6.4%;
    transform: rotate(11deg);
    color: rgba(37, 99, 155, 0.75);
  }
  .itinerary-who-stamp-3 {
    left: 84.2%;
    top: 12.2%;
    width: 14.2%;
    height: 6.5%;
    transform: rotate(11deg);
    color: rgba(37, 99, 155, 0.78);
  }
  .itinerary-who-stamp-top {
    font-size: 7.5px;
    font-weight: 800;
    line-height: 1.1;
  }
  .itinerary-who-stamp-date {
    font-size: 8px;
    font-weight: 700;
    line-height: 1.25;
  }
  .itinerary-who-stamp-bot {
    font-size: 7px;
    font-weight: 800;
    line-height: 1.1;
  }

  /* Page 3: Highlights & Special Features */
  .itinerary-highlights-page {
    background: linear-gradient(160deg, #06386b 0%, #0b4c8c 55%, #0d2b57 100%);
    color: #ffffff;
    padding: 40px 40px 28px;
  }
  .itinerary-hl-title {
    margin: 0 0 18px;
    font-size: 34px;
    font-weight: 800;
    letter-spacing: 0.01em;
    color: #ffffff;
  }
  .itinerary-hl-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 28px;
    margin-bottom: 28px;
  }
  .itinerary-hl-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 13.5px;
    line-height: 1.45;
    color: #f1f5f9;
  }
  .itinerary-hl-plane { color: #D9AE32; font-size: 14px; flex-shrink: 0; margin-top: 1px; }
  .itinerary-features-card {
    background: #ffffff;
    color: #081F3A;
    border-radius: 16px;
    padding: 22px 24px;
    margin-top: auto;
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.2);
  }
  .itinerary-features-heading {
    text-align: center;
    font-size: 20px;
    font-weight: 800;
    color: #081F3A;
    margin: 0 0 16px;
  }
  .itinerary-features-row {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 10px;
    text-align: center;
    margin-bottom: 18px;
  }
  .itinerary-feature-badge {
    width: 42px;
    height: 42px;
    margin: 0 auto 6px;
    border-radius: 9999px;
    background: #c81e2b;
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    font-weight: 800;
  }
  .itinerary-feature-label { font-size: 10.5px; font-weight: 700; color: #334155; margin: 0; }
  .itinerary-stats-bar {
    background: #c81e2b;
    color: #ffffff;
    border-radius: 12px;
    padding: 14px 18px;
    text-align: center;
  }
  .itinerary-stats-top {
    display: flex;
    justify-content: space-around;
    font-size: 13px;
    font-weight: 800;
    margin-bottom: 8px;
  }
  .itinerary-stats-pills {
    display: flex;
    justify-content: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .itinerary-stats-pills span {
    background: #ffffff;
    color: #c81e2b;
    font-size: 10px;
    font-weight: 800;
    padding: 3px 10px;
    border-radius: 4px;
    text-transform: uppercase;
  }

  /* Paginated Itinerary & Pricing Pages (Brochure Paper Style) */
  .itinerary-paper {
    color: #1e293b;
    background: #faf9f7;
    font: 10pt/1.55 "Albert Sans", Arial, Helvetica, sans-serif;
    overflow-wrap: anywhere;
  }
  .itinerary-paper * { box-sizing: border-box; }
  .itinerary-sheet {
    position: relative;
    display: block;
    width: 100%;
    max-width: 794px;
    height: 1122px;
    min-height: 1122px;
    max-height: 1122px;
    padding: 10mm 14mm 10mm;
    background:
      linear-gradient(135deg, transparent 88%, rgba(21, 130, 196, 0.08) 88%),
      linear-gradient(315deg, transparent 88%, rgba(245, 130, 32, 0.07) 88%),
      radial-gradient(circle at 95% 8%, rgba(21, 130, 196, 0.06) 0%, transparent 28%),
      radial-gradient(circle at 4% 92%, rgba(8, 31, 58, 0.05) 0%, transparent 26%),
      #faf9f7;
    border-top: 1px solid #e2e8f0;
    margin-bottom: 16px;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
  }
  .itinerary-sheet::before {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    width: 0;
    height: 0;
    border-top: 34mm solid rgba(21, 130, 196, 0.14);
    border-left: 34mm solid transparent;
    pointer-events: none;
  }
  .itinerary-sheet::after {
    content: "";
    position: absolute;
    bottom: 0;
    left: 0;
    width: 0;
    height: 0;
    border-bottom: 30mm solid rgba(245, 130, 32, 0.14);
    border-right: 30mm solid transparent;
    pointer-events: none;
  }
  .itinerary-pages { width: 100%; border-collapse: collapse; position: relative; z-index: 1; }
  .itinerary-pages > thead > tr > td, .itinerary-pages > tbody > tr > td { padding: 0; vertical-align: top; }
  .itinerary-letterhead { min-height: 18mm; display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 2px solid #081F3A; padding: 1.5mm 0 2.5mm; }
  .itinerary-letterhead img { width: min(50mm, 40%); height: auto; object-fit: contain; }
  .itinerary-services { text-align: right; color: #081F3A; font-size: 8pt; line-height: 1.35; }
  .itinerary-services p { margin: 0; }
  .itinerary-document-body { padding-top: 5mm; }
  .itinerary-section-kicker { color: #081F3A; font-size: 16pt; font-weight: 800; letter-spacing: 0.04em; margin: 0 0 2.5mm; text-transform: uppercase; border-left: 4px solid #f58220; padding-left: 3mm; }
  .itinerary-intro { margin: 0 0 3.5mm; color: #334155; font-size: 9.8pt; }
  .itinerary-summary { margin: 0 0 5mm; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5mm 6mm; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 3mm 4mm; color: #0f172a; font-size: 9.5pt; }
  .itinerary-summary p { margin: 0; }

  /* Full-page Day Brochure Sheets (Alternating Background Images) */
  .itinerary-day-full-page {
    position: relative;
    background: #faf9f7;
    color: #1e293b;
    font-family: "Albert Sans", Arial, Helvetica, sans-serif;
    padding: 10mm 15mm 44mm;
    justify-content: flex-start;
    gap: 3.5mm;
  }
  .itinerary-day-full-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    z-index: 0;
    pointer-events: none;
  }
  .itinerary-day-full-content {
    position: relative;
    z-index: 1;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 3.5mm;
    overflow: hidden;
  }
  .itinerary-day-full-page .itinerary-letterhead {
    background: rgba(255, 255, 255, 0.94);
    border: 1px solid #e2e8f0;
    border-bottom: 2px solid #081F3A;
    border-radius: 10px;
    padding: 2.5mm 4.5mm;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
  }
  .itinerary-day-full-page .itinerary-day-block {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    margin-bottom: 0;
    padding-bottom: 0;
    border-bottom: none;
  }
  .itinerary-day-full-page .itinerary-day-block-no-images .itinerary-day-heading {
    font-size: 15.5pt !important;
    margin-bottom: 4mm !important;
  }
  .itinerary-day-full-page .itinerary-day-block-no-images .itinerary-day-body p {
    font-size: 11.5pt !important;
    line-height: 1.75 !important;
    margin-bottom: 3mm;
  }
  .itinerary-day-full-page .itinerary-day-block-no-images .itinerary-day-bullets {
    gap: 3.5mm;
    font-size: 11.5pt;
    line-height: 1.75;
    margin-top: 3mm;
  }
  .itinerary-day-full-page .itinerary-day-block-no-images .itinerary-day-bullets li::before {
    width: 4mm;
    height: 4mm;
    margin-top: 1.5mm;
  }
  .itinerary-day-full-page .itinerary-day-block-no-images .itinerary-day-meta {
    margin-top: 6mm !important;
    padding: 3.5mm 4.5mm;
    font-size: 10.5pt !important;
    line-height: 1.65;
    gap: 1.8mm;
  }
  .itinerary-day-side-footer {
    position: absolute;
    bottom: 14mm;
    z-index: 2;
    max-width: 112mm;
    border-top: 2px solid #081F3A;
    padding-top: 2.5mm;
    font-size: 8.5pt;
    line-height: 1.5;
    color: #1e293b;
  }
  .itinerary-day-side-footer p { margin: 0; }
  .itinerary-day-side-footer-right {
    right: 15mm;
    text-align: right;
  }
  .itinerary-day-side-footer-left {
    left: 15mm;
    text-align: left;
  }
  .itinerary-day-full-page .itinerary-day-meta {
    background: rgba(255, 255, 255, 0.85);
    border-radius: 0 8px 8px 0;
    padding: 2.5mm 3.5mm;
    border-left: 3px solid #1582c4;
  }
  .itinerary-day-full-page .itinerary-day-images {
    flex: 0 0 auto;
    margin-top: auto;
    padding-top: 3.5mm;
  }
  .itinerary-day-full-page .itinerary-day-images-2x2 {
    grid-auto-rows: auto;
  }
  .itinerary-day-full-page .itinerary-day-images-2x2 img {
    height: 35mm;
    border-radius: 0;
  }
  .itinerary-day-full-page .itinerary-day-images-1x2 {
    flex: 0 0 auto;
    margin-top: auto;
    padding-top: 4mm;
  }
  .itinerary-day-full-page .itinerary-day-images-1x2 img {
    height: 46mm;
    border-radius: 0;
  }
  .itinerary-day-full-page .itinerary-day-images-1x4 {
    flex: 0 0 auto;
    margin-top: auto;
    padding-top: 4mm;
  }
  .itinerary-day-full-page .itinerary-day-images-1x4 img {
    height: 32mm;
    border-radius: 0;
  }
  .itinerary-day-bullets {
    margin: 2.5mm 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 2.4mm;
    color: #1e293b;
    font-size: 10.5pt;
    line-height: 1.6;
  }
  .itinerary-day-bullets li {
    margin: 0;
    display: flex;
    align-items: flex-start;
    gap: 2.2mm;
  }
  .itinerary-day-bullets li::before {
    content: "";
    width: 3.6mm;
    height: 3.6mm;
    flex-shrink: 0;
    margin-top: 1.1mm;
    background: url("/images/bullet-arrow.png") no-repeat center / contain;
  }

  /* Brochure Day Blocks */
  .itinerary-day-block { margin-bottom: 5mm; padding-bottom: 3.5mm; border-bottom: 1px dashed #cbd5e1; break-inside: avoid; }
  .itinerary-day-block:last-child { border-bottom: none; }
  .itinerary-day-heading-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 4mm;
    margin: 0 0 3mm;
  }
  .itinerary-day-meals-inline {
    flex-shrink: 0;
    font-size: 9.8pt;
    font-weight: 700;
    color: #081F3A;
    white-space: nowrap;
  }
  .itinerary-day-meals-inline span {
    color: #f58220;
    text-transform: uppercase;
    margin-right: 1.2mm;
  }
  .itinerary-day-heading { display: flex; align-items: baseline; gap: 2mm; margin: 0 0 1.8mm; font-size: 11.5pt; font-weight: 800; color: #1582c4; }
  .itinerary-day-heading span.itinerary-day-num { color: #f58220; text-transform: uppercase; }
  .itinerary-day-body p { margin: 0 0 1.6mm; white-space: pre-wrap; color: #1e293b; font-size: 9.8pt; line-height: 1.55; }
  .itinerary-day-meta { margin-top: 1.8mm; display: grid; gap: 1mm; font-size: 9.2pt; color: #334155; padding-left: 3mm; border-left: 2px solid #cbd5e1; }
  .itinerary-day-meta p { margin: 0; }
  .itinerary-day-images { margin-top: 3mm; display: grid; gap: 2.5mm; break-inside: avoid; }
  .itinerary-day-images-2x2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .itinerary-day-images-1x2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .itinerary-day-images-1x4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .itinerary-day-images img { width: 100%; height: 34mm; object-fit: cover; border-radius: 0; border: 1px solid #cbd5e1; display: block; }
  .itinerary-day-images-1x4 img { height: 26mm; }

  .itinerary-price-pill {
    margin: 2.5mm 0 3mm;
    background: linear-gradient(135deg, #081F3A 0%, #1582c4 100%);
    color: #ffffff;
    border-radius: 12px;
    padding: 3.5mm 5mm;
    text-align: center;
    box-shadow: 0 4px 12px rgba(8, 31, 58, 0.18);
    break-inside: avoid;
  }
  .itinerary-price-pill p { margin: 0; }
  .itinerary-price-pill .itinerary-price-title { font-size: 11.5pt; font-weight: 800; letter-spacing: 0.01em; }
  .itinerary-price-pill .itinerary-price-sub { font-size: 9.8pt; opacity: 0.95; margin-top: 1mm; font-weight: 600; }

  .itinerary-inc-exc-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2.8mm;
    margin-top: 2.2mm;
    break-inside: avoid;
    align-items: stretch;
  }
  .itinerary-inc-exc-box {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 0;
    padding: 2.2mm 3mm;
    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.05);
  }
  .itinerary-inc-exc-box.is-inclusion {
    border-top: 3px solid #16a34a;
    background: #f0fdf4;
  }
  .itinerary-inc-exc-box.is-exclusion {
    border-top: 3px solid #dc2626;
    background: #fef2f2;
  }
  .itinerary-inc-exc-box h2 {
    font-size: 9.5pt;
    margin: 0 0 1.2mm;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .itinerary-inc-exc-box.is-inclusion h2 { color: #15803d; }
  .itinerary-inc-exc-box.is-exclusion h2 { color: #b91c1c; }

  .itinerary-extra { margin-top: 2mm; }
  .itinerary-extra h2 { font-size: 9.6pt; margin: 0 0 0.9mm; color: #1582c4; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; }
  .itinerary-extra p { white-space: pre-wrap; margin: 0; color: #1e293b; font-size: 8.3pt; line-height: 1.34; }
  .itinerary-tri-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 0.6mm; color: #1e293b; font-size: 8.4pt; line-height: 1.32; }
  .itinerary-tri-list li { display: flex; align-items: flex-start; gap: 2mm; }
  .itinerary-tri-list li::before {
    content: "";
    width: 3.2mm;
    height: 3.2mm;
    flex-shrink: 0;
    margin-top: 0.9mm;
    background: url("/images/bullet-arrow.png") no-repeat center / contain;
  }
  .itinerary-quotation { width: 100%; border-collapse: collapse; color: #1e293b; font-size: 9.6pt; background: #ffffff; border-radius: 8px; overflow: hidden; }
  .itinerary-quotation th, .itinerary-quotation td { border-bottom: 1px solid #e2e8f0; padding: 2mm 3mm; }
  .itinerary-quotation th { text-align: left; }
  .itinerary-quotation td { text-align: right; }
  .itinerary-quotation tr:last-child { font-weight: 800; color: #081F3A; background: #f1f5f9; }
  .itinerary-cancel-table { width: 68%; margin: 1.6mm auto 0; border-collapse: collapse; font-size: 8.2pt; color: #1e4e79; background: #ffffff; break-inside: avoid; }
  .itinerary-cancel-table th, .itinerary-cancel-table td { border: 1px solid #0f172a; padding: 1mm 2.5mm; text-align: center; }
  .itinerary-cancel-table th { background: #ffffff; color: #1e4e79; font-weight: 800; }
  .itinerary-cancel-signoff { margin-top: 2mm; text-align: center; color: #1e4e79; font-weight: 800; font-size: 8.5pt; line-height: 1.45; }

  .itinerary-bank-table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 1.4mm;
    font-size: 8.2pt;
    background: #ffffff;
    break-inside: avoid;
  }
  .itinerary-bank-table th,
  .itinerary-bank-table td {
    border: 1px solid #0f172a;
    padding: 1mm 2.4mm;
    text-align: left;
    vertical-align: middle;
  }
  .itinerary-bank-table th {
    width: 38%;
    color: #1e4e79;
    font-weight: 700;
  }
  .itinerary-bank-table td {
    color: #1e293b;
  }
  .itinerary-bank-table td.is-bold {
    color: #1e4e79;
    font-weight: 800;
  }

  .itinerary-footer { margin-top: 2.5mm; padding-top: 2mm; border-top: 2px solid #081F3A; text-align: center; font-size: 8.2pt; line-height: 1.4; color: #1e293b; break-inside: avoid; }
  .itinerary-footer p { margin: 0; }

  /* Feedback / Google Reviews Page */
  .itinerary-feedback-page {
    position: relative;
    background: #faf7f2;
    color: #0f172a;
    font-family: "Albert Sans", Arial, Helvetica, sans-serif;
    padding: 0;
    overflow: hidden;
  }
  .itinerary-fb-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    display: block;
    z-index: 0;
    pointer-events: none;
  }
  .itinerary-fb-slot {
    position: absolute;
    z-index: 2;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 16px 14px 12px;
    box-sizing: border-box;
    overflow: hidden;
  }
  .itinerary-fb-slot-top {
    height: 44%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 3px;
  }
  .itinerary-fb-slot-bottom {
    height: 50%;
    display: flex;
    align-items: center;
  }
  .itinerary-fb-author { font-size: 11px; color: #081F3A; font-weight: 800; margin: 0; }
  .itinerary-fb-quote-title { font-size: 12.5px; font-weight: 800; color: #0f172a; margin: 0; line-height: 1.2; }
  .itinerary-fb-stars { color: #f59e0b; font-size: 12px; letter-spacing: 1.5px; line-height: 1; }
  .itinerary-fb-body { font-size: 10.5px; line-height: 1.42; color: #ffffff; margin: 0; font-weight: 500; }
  .itinerary-fb-slot.is-sm .itinerary-fb-author { font-size: 10px; }
  .itinerary-fb-slot.is-sm .itinerary-fb-quote-title { font-size: 11px; }
  .itinerary-fb-slot.is-sm .itinerary-fb-stars { font-size: 10.5px; }
  .itinerary-fb-slot.is-sm .itinerary-fb-body { font-size: 9.2px; line-height: 1.35; }

  /* Final Closing Page */
  .itinerary-closing-page {
    background: #ffffff;
    padding: 0;
    overflow: hidden;
    justify-content: center;
    align-items: center;
    page-break-after: auto;
    break-after: auto;
    margin-bottom: 0;
  }
  .itinerary-closing-full-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    display: block;
  }
  .itinerary-closing-hero {
    text-align: center;
    margin: auto 0;
    max-width: 540px;
  }
  .itinerary-closing-hero h3 { font-size: 34px; font-weight: 900; margin: 0 0 14px; letter-spacing: 0.02em; }
  .itinerary-closing-hero p { font-size: 15px; line-height: 1.65; color: #e0f2fe; margin: 0; }
  .itinerary-closing-card {
    width: 100%;
    background: #ffffff;
    color: #081F3A;
    border-radius: 22px;
    padding: 24px 28px 18px;
    text-align: center;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.32);
  }
  .itinerary-closing-card img { height: 60px; width: auto; object-fit: contain; margin: 0 auto 8px; }
  .itinerary-closing-tagline { font-size: 11px; font-weight: 700; color: #475569; margin: 0 0 14px; letter-spacing: 0.06em; text-transform: uppercase; }
  .itinerary-closing-bar {
    background: #1582c4;
    color: #ffffff;
    border-radius: 10px;
    padding: 9px 14px;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.02em;
  }

  @media screen and (max-width: 520px) {
    .itinerary-letterhead { align-items: flex-start; }
    .itinerary-services { font-size: 7.5pt; }
    .itinerary-paper { font-size: 9.5pt; }
    .itinerary-hl-grid { grid-template-columns: 1fr; }
    .itinerary-features-row { grid-template-columns: repeat(2, 1fr); }
    .itinerary-cover-dest { font-size: 36px; }
  }
`;

export const itineraryPrintStyles = `
  @page { size: A4 portrait; margin: 0; }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    width: 100%;
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  @media print {
    .itinerary-preview-pages,
    .itinerary-brochure-root {
      width: 100% !important;
      max-width: none !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    .itinerary-brochure-page {
      width: 100% !important;
      max-width: none !important;
      height: 100vh !important;
      min-height: 100vh !important;
      max-height: 100vh !important;
      margin: 0 !important;
      overflow: hidden !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      page-break-after: always !important;
      break-after: page !important;
    }
    .itinerary-sheet {
      width: 100% !important;
      max-width: none !important;
      height: 100vh !important;
      min-height: 100vh !important;
      max-height: 100vh !important;
      padding: 10mm 14mm 10mm !important;
      border-top: 0 !important;
      margin: 0 !important;
      overflow: hidden !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      page-break-after: always !important;
      break-after: page !important;
    }
    .itinerary-brochure-page:last-child,
    .itinerary-sheet:last-child,
    .itinerary-closing-page {
      page-break-after: auto !important;
      break-after: auto !important;
    }
    .itinerary-pages > thead, .itinerary-schedule > thead { display: table-header-group; break-inside: avoid; }
    .itinerary-schedule tr { break-inside: avoid; }
    .itinerary-extra h2 { break-after: avoid; }
  }
`;

export async function printItineraryDocument(content: HTMLElement, title: string) {
  const frame = document.createElement("iframe");
  frame.title = "Printable itinerary";
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;bottom:0;right:0";
  document.body.append(frame);
  const printWindow = frame.contentWindow;
  const printDocument = frame.contentDocument;
  if (!printWindow || !printDocument) {
    frame.remove();
    throw new Error("Unable to open the print preview.");
  }
  const base = printDocument.createElement("base");
  base.href = document.baseURI;
  const style = printDocument.createElement("style");
  style.textContent = itineraryPaperStyles + itineraryPrintStyles;
  printDocument.head.append(base, style);
  printDocument.documentElement.lang = "en";
  printDocument.title = title;
  printDocument.body.append(content.cloneNode(true));
  await Promise.allSettled(Array.from(printDocument.images, (image) => image.decode()));
  await printDocument.fonts.ready;
  printWindow.addEventListener("afterprint", () => frame.remove(), { once: true });
  printWindow.focus();
  printWindow.print();
}

function formatCoverSummaryDate(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "—";
  const parsed = new Date(/^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00` : trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  return parsed.toDateString();
}

export default function ItineraryPrintDocument({ form, advisorName }: {
  form: ItineraryFormState;
  advisorName: string | null;
}) {
  const destination = form.destination || form.title || "Travel itinerary";
  const welcomeText = (form.welcome_message || "").replace(/Neo Aspire Journeys/gi, "Aspire Holidays");
  const inclusions = form.package_info.inclusions.filter(Boolean);
  const exclusions = form.package_info.exclusions.filter(Boolean);
  const nights = form.trip_details.nights;
  const days = form.trip_details.days_count;
  const durationBadge =
    nights !== null && days !== null
      ? `${nights} NIGHTS / ${days} DAYS`
      : `${form.days.length} DAYS TOUR`;
  const durationLine =
    nights !== null && days !== null
      ? `${String(nights).padStart(2, "0")} ${nights === 1 ? "Night" : "Nights"} and ${String(days).padStart(2, "0")} ${days === 1 ? "Day" : "Days"}`
      : `${form.days.length} ${form.days.length === 1 ? "Day" : "Days"}`;

  const coverImage = form.package_info.cover_image?.trim() || "";
  const isDarkText = form.package_info.cover_text_theme === "dark";
  const coverTextColor = getCoverTextHex(form.package_info.cover_text_theme);
  const bookingId = form.customer_details.lead_number.trim() || "—";
  const clientName = form.customer_name.trim() || "—";
  const shortDuration =
    nights !== null && days !== null ? `${nights}N / ${days}D` : `${form.days.length}D`;
  const startDateFormatted = formatCoverSummaryDate(form.travel_date);
  const endDateFormatted = formatCoverSummaryDate(form.trip_details.end_date);
  const adultsCount = String(form.trip_details.adults ?? 0).padStart(2, "0");
  const kidsCount = String(form.trip_details.children ?? 0).padStart(2, "0");

  return (
    <div className="itinerary-brochure-root">
      {/* PAGE 1: COVER PAGE */}
      <section className={`itinerary-brochure-page itinerary-brochure-front itinerary-cover-page${isDarkText ? " itinerary-cover-dark-text" : ""}`}>
        {coverImage && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverImage} alt="" className="itinerary-cover-bg" />
          </>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/aspire-cover-torn-logo.png"
          alt="Aspire Holidays"
          className="itinerary-cover-logo"
        />
        <div className="itinerary-cover-top" style={{ color: coverTextColor }}>
          <h1 className="itinerary-cover-dest" style={{ color: coverTextColor }}>{destination}</h1>
          <div className="itinerary-cover-duration" style={{ color: coverTextColor }}>
            {nights !== null && days !== null ? (
              <>
                <span className="itinerary-cover-dur-num">{nights}</span>
                <span className="itinerary-cover-dur-unit">NIGHTS /</span>
                <span className="itinerary-cover-dur-num">{days}</span>
                <span className="itinerary-cover-dur-unit">DAYS</span>
              </>
            ) : (
              <span className="itinerary-cover-dur-unit">{durationBadge}</span>
            )}
          </div>
        </div>

        {!coverImage && (
          <div className="itinerary-cover-skyline">
            <svg viewBox="0 0 800 210" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", width: "100%", height: "auto" }}>
              <path d="M0 210V155H38V115H72V165H110V88H146V165H180V125H225V165H260V60H295V165H330V105H368V165H405V30L422 10L439 30V165H475V95H515V165H555V72H595V165H635V115H678V165H720V82H762V165H800V210H0Z" fill="rgba(255,255,255,0.12)" />
              <path d="M0 210V178H90V145H140V178H230V135H285V178H390V120H455V178H570V142H640V178H730V150H800V210H0Z" fill="rgba(217,174,50,0.2)" />
            </svg>
          </div>
        )}

        <div className="itinerary-cover-summary-wrap">
          <div className="itinerary-ticket-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/trip-summary-ticket.png"
              alt="Trip Summary"
              className="itinerary-ticket-bg"
            />
            <div className="itinerary-ticket-slot itinerary-ticket-top-title">
              TRIP SUMMARY
            </div>
            <div className="itinerary-ticket-slot itinerary-ticket-pill">
              TICKET STUB
            </div>
            <div className="itinerary-ticket-slot itinerary-ticket-trip-to">
              <span className="itinerary-ticket-label">TRIP TO</span>
              <span className="itinerary-ticket-value">{destination}</span>
            </div>

            <div
              className="itinerary-ticket-slot itinerary-ticket-cell"
              style={{ left: "7.5%", top: "29.4%", width: "41.5%", height: "7.8%" }}
            >
              <span className="itinerary-ticket-label">NAME</span>
              <span className="itinerary-ticket-value">{clientName}</span>
            </div>
            <div
              className="itinerary-ticket-slot itinerary-ticket-cell"
              style={{ left: "51%", top: "29.4%", width: "41.5%", height: "7.8%" }}
            >
              <span className="itinerary-ticket-label">LEAD ID</span>
              <span className="itinerary-ticket-value">{bookingId}</span>
            </div>

            <div
              className="itinerary-ticket-slot itinerary-ticket-cell"
              style={{ left: "7.5%", top: "37.5%", width: "41.5%", height: "7.6%" }}
            >
              <span className="itinerary-ticket-label">START DATE</span>
              <span className="itinerary-ticket-value">{startDateFormatted}</span>
            </div>
            <div
              className="itinerary-ticket-slot itinerary-ticket-cell"
              style={{ left: "51%", top: "37.5%", width: "41.5%", height: "7.6%" }}
            >
              <span className="itinerary-ticket-label">NO. OF NIGHTS</span>
              <span className="itinerary-ticket-value">{shortDuration}</span>
            </div>

            <div
              className="itinerary-ticket-slot itinerary-ticket-cell"
              style={{ left: "7.5%", top: "45.3%", width: "41.5%", height: "7.5%" }}
            >
              <span className="itinerary-ticket-label">END DATE</span>
              <span className="itinerary-ticket-value">{endDateFormatted}</span>
            </div>
            <div
              className="itinerary-ticket-slot itinerary-ticket-cell"
              style={{ left: "51%", top: "45.3%", width: "41.5%", height: "7.5%" }}
            >
              <span className="itinerary-ticket-label">TOTAL ADULTS</span>
              <span className="itinerary-ticket-value">{adultsCount}</span>
            </div>

            <div
              className="itinerary-ticket-slot itinerary-ticket-cell"
              style={{ left: "7.5%", top: "53.1%", width: "41.5%", height: "10.4%" }}
            >
              <span className="itinerary-ticket-label">TOTAL KIDS</span>
              <span className="itinerary-ticket-value">{kidsCount}</span>
            </div>
            <div
              className="itinerary-ticket-slot itinerary-ticket-cell"
              style={{ left: "51%", top: "53.1%", width: "41.5%", height: "10.4%" }}
            >
              <span className="itinerary-ticket-label">DURATION</span>
              <span className="itinerary-ticket-value">{durationLine}</span>
            </div>

            <div className="itinerary-ticket-slot itinerary-ticket-band">
              <span className="itinerary-ticket-band-title">TRIP SUMMARY</span>
              <span className="itinerary-ticket-band-sub">ITINERARY PASS</span>
            </div>

            <div className="itinerary-ticket-slot itinerary-ticket-stub-lines">
              <p><strong>LEAD ID:</strong> {bookingId}</p>
              <p><strong>NAME:</strong> {clientName}</p>
              <p><strong>TRIP TO:</strong> {destination}</p>
              <p><strong>NO. OF NIGHTS:</strong> {shortDuration}</p>
              <p><strong>START:</strong> {startDateFormatted} &nbsp;|&nbsp; <strong>END:</strong> {endDateFormatted}</p>
              <p><strong>ADULTS:</strong> {adultsCount} &nbsp;|&nbsp; <strong>KIDS:</strong> {kidsCount}</p>
            </div>
          </div>
        </div>

        <div className="itinerary-cover-trust">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/trust-stamp-card.png?v=3"
            alt="At Aspire Holidays, we guarantee 100% customer satisfaction. Google Reviews 4.8"
            className="itinerary-cover-trust-stamp"
          />
        </div>
      </section>

      {/* PAGE 2: WHO WE ARE */}
      <section className="itinerary-brochure-page itinerary-brochure-front itinerary-who-page">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/who-we-are-bg.jpg" alt="" className="itinerary-who-bg" />

        <div className="itinerary-who-slot itinerary-who-logo-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/aspire-cover-torn-logo.png" alt="Aspire Holidays" />
        </div>

        <div className="itinerary-who-slot itinerary-who-stamp itinerary-who-stamp-3">
          <span className="itinerary-who-stamp-top">PASSPORT</span>
          <span className="itinerary-who-stamp-date">20 JULY 2025</span>
          <span className="itinerary-who-stamp-bot">ARRIVAL</span>
        </div>

        <div className="itinerary-who-slot itinerary-who-stamp itinerary-who-stamp-2">
          <span className="itinerary-who-stamp-top">PASSPORT POST</span>
          <span className="itinerary-who-stamp-date">16 JULY 2025</span>
          <span className="itinerary-who-stamp-bot">ARRIVAL</span>
        </div>

        <div className="itinerary-who-slot itinerary-who-stamp itinerary-who-stamp-1">
          <span className="itinerary-who-stamp-top">ENTRY</span>
          <span className="itinerary-who-stamp-date">26 SEP 2025</span>
          <span className="itinerary-who-stamp-bot">ASPIRE HOLIDAYS</span>
        </div>

        <div className="itinerary-who-slot itinerary-who-hero">
          <h2 className="itinerary-who-title">WHO WE ARE</h2>
          <p className="itinerary-who-subtitle">A JOURNEY OF TRUST &amp; EXCELLENCE</p>
        </div>

        <div className="itinerary-who-slot itinerary-who-copy">
          <p>
            At Aspire Holidays, we prioritize respect and humility towards our clients, ensuring a
            successful journey. We provide transparent and economical solutions for business and
            leisure travelers.
          </p>
          <p>
            Our all-inclusive group tours cover global meals, 4-star accommodations, entry fees, and
            transport, guaranteeing no hidden costs. Our experienced tour managers travel with the
            group, offering a fully guided, seamless experience.
          </p>
          <p>
            With flexible, customizable payment options and tailor-made holiday choices, we provide
            an unmatched all-inclusive travel experience at an unbeatable value.
          </p>
          <div className="itinerary-who-signoff">
            <p className="itinerary-who-signoff-lead">Enjoy your travel with us :</p>
            <p className="itinerary-who-signoff-team">Aspire Holidays Leadership Team</p>
          </div>
        </div>

        <div className="itinerary-who-slot itinerary-who-cv-heading">OUR CORE VALUES</div>

        <div className="itinerary-who-slot itinerary-who-cv-card-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/aspire-holidays-logo.png" alt="Aspire Holidays" />
          <span>
            Core
            <br />
            Values
          </span>
        </div>

        <div className="itinerary-who-slot itinerary-who-cv-labels">
          <span>Respect</span>
          <span>Excellence</span>
          <span>Dedication</span>
          <span>Integrity</span>
          <span>Humility</span>
          <span>
            Care &amp;
            <br />
            Guidance
          </span>
        </div>

        <h3 className="itinerary-who-slot itinerary-who-features-title">Special Features</h3>

        <div className="itinerary-who-slot itinerary-who-features-labels">
          <span>
            Various
            <br />
            Itineraries
          </span>
          <span>
            Flexible
            <br />
            Dates
          </span>
          <span>
            Best
            <br />
            Hotels
          </span>
          <span>
            Luxury
            <br />
            Transport
          </span>
          <span>
            Curated
            <br />
            Dining
          </span>
          <span>
            Top
            <br />
            Attractions
          </span>
          <span>
            Expert Tour
            <br />
            Managers
          </span>
        </div>

        <div className="itinerary-who-slot itinerary-who-stats">
          <div className="itinerary-who-stat">
            <span className="itinerary-who-stat-num">
              15<span>+</span>
            </span>
            <span className="itinerary-who-stat-label">
              YEARS
              <br />
              EXPERIENCE
            </span>
          </div>
          <div className="itinerary-who-stat">
            <span className="itinerary-who-stat-num">
              100<span>+</span>
            </span>
            <span className="itinerary-who-stat-label">
              COUNTRIES
              <br />
              WORLDWIDE
            </span>
          </div>
          <div className="itinerary-who-stat">
            <span className="itinerary-who-stat-num">
              25,000<span>+</span>
            </span>
            <span className="itinerary-who-stat-label">
              HAPPY
              <br />
              TRAVELERS
            </span>
          </div>
        </div>

        <div className="itinerary-who-slot itinerary-who-pills">
          <span style={{ color: "#1582c4" }}>GROUP TOURS</span>
          <span className="itinerary-who-pill-sep" />
          <span style={{ color: "#f58220" }}>TAILOR MADE HOLIDAYS</span>
          <span className="itinerary-who-pill-sep" />
          <span style={{ color: "#1582c4" }}>CORPORATE TRAVEL</span>
        </div>
      </section>

      {/* ONE DAY = ONE FULL-BLEED PAGE (Alternating Day Backgrounds: 1, 3, 5 -> Image 1; 2, 4, 6 -> Image 2) */}
      {form.days.map((day, index) => {
        const bgImage = index % 2 === 0 ? "/images/day-bg/day-bg-1.jpg" : "/images/day-bg/day-bg-2.jpg";
        const { paragraphs, points } = splitDayNotes(day.notes, day.sightseeing_format);
        const location = day.location?.trim();
        const title = day.title.trim().replace(/^day\s*\d+\s*[:\-–—.]?\s*/i, "").trim();
        const transportSentence = getDayTransportSentence(day);
        const hotelSentence = getDayHotelSentence(day);
        const stay = getDayHotelStay(day);
        const totalRooms =
          stay.enabled || Boolean(day.hotel?.trim())
            ? getDayHotelAllocations(stay).reduce((sum, item) => sum + Math.max(1, item.rooms), 0)
            : 0;
        const titleHasLocation = location?.split(" → ").every((place) => title.toLowerCase().includes(place.toLowerCase()));
        const heading = location && title && !titleHasLocation ? `${location} — ${title}` : title || location;
        return (
          <section
            key={`day-page-${index}`}
            className="itinerary-brochure-page itinerary-brochure-front itinerary-day-full-page"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={bgImage} alt="" className="itinerary-day-full-bg" />
            <div className="itinerary-day-full-content">
              <header className="itinerary-letterhead">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/aspire-holidays-logo.png" alt="Aspire Holidays" />
                <div className="itinerary-services">
                  <p>Domestic &amp; International Tours</p>
                  <p>Corporate, Family &amp; Honeymoon Tours</p>
                  <p>Ticketing, Passport &amp; Visa Services</p>
                  {advisorName && <p><strong>Follow-up contact:</strong> {advisorName}</p>}
                </div>
              </header>

              {index === 0 && (
                <div>
                  <p className="itinerary-section-kicker">Travel Itinerary</p>
                  {welcomeText && <p className="itinerary-intro">{welcomeText}</p>}
                </div>
              )}

              <article
                className={`itinerary-day-block ${
                  !(day.images && day.images.length > 0) ? "itinerary-day-block-no-images" : ""
                }`}
              >
                <div className="itinerary-day-heading-row">
                  <h3 className="itinerary-day-heading" style={{ fontSize: "14pt", marginBottom: 0 }}>
                    <span className="itinerary-day-num">Day {String(index + 1).padStart(2, "0")}:</span>
                    <span>{heading || "Sightseeing & leisure"}</span>
                  </h3>
                  {(day.meal_plan || day.meals) && (
                    <span className="itinerary-day-meals-inline">
                      <span>Meals:</span>
                      {[day.meal_plan, day.meals].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </div>
                <div className="itinerary-day-body">
                  {paragraphs.map((para, i) => (
                    <p key={`p-${i}`} style={{ fontSize: "10.5pt", lineHeight: 1.6 }}>{para}</p>
                  ))}
                  {day.intro && <p>{day.intro}</p>}
                  {(points.length > 0 || (day.activities && day.activities.some((a) => a.name.trim())) || Boolean(getDayCruiseSentence(day.cruise))) && (
                    <ul className="itinerary-day-bullets">
                      {points.map((pt, i) => (
                        <li key={`li-${i}`}>{pt}</li>
                      ))}
                      {getDayCruiseSentence(day.cruise) && (
                        <li key="cruise-item">{getDayCruiseSentence(day.cruise)}</li>
                      )}
                      {(day.activities ?? [])
                        .filter((a) => a.name.trim())
                        .map((a, i) => (
                          <li key={`act-${i}`}>
                            {formatDayActivitySentence(a, form.pricing_details.currency)}
                          </li>
                        ))}
                    </ul>
                  )}
                  {day.closing && <p style={{ marginTop: "2.5mm" }}>{day.closing}</p>}
                </div>
                {(transportSentence || hotelSentence || totalRooms > 0) && (
                  <div className="itinerary-day-meta" style={{ marginTop: "4mm", fontSize: "9.8pt" }}>
                    {(transportSentence || totalRooms > 0) && (
                      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "4mm" }}>
                        <p style={{ margin: 0 }}>
                          {transportSentence && (
                            <>
                              <strong>Transport:</strong> {transportSentence}
                            </>
                          )}
                        </p>
                        {totalRooms > 0 && (
                          <p style={{ margin: 0, flexShrink: 0, whiteSpace: "nowrap" }}>
                            <strong>No. of Rooms:</strong> {totalRooms}
                          </p>
                        )}
                      </div>
                    )}
                    {hotelSentence && <p><strong>Stay:</strong> {hotelSentence}</p>}
                  </div>
                )}
                {day.images && day.images.length > 0 && (
                  <div
                    className={`itinerary-day-images ${
                      day.image_layout === "1x4"
                        ? "itinerary-day-images-1x4"
                        : day.image_layout === "1x2"
                          ? "itinerary-day-images-1x2"
                          : "itinerary-day-images-2x2"
                    }`}
                  >
                    {day.images.slice(0, day.image_layout === "1x2" ? 2 : 4).map((src, imgIdx) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={imgIdx} src={src} alt="" />
                    ))}
                  </div>
                )}
              </article>
            </div>
            <footer
              className={`itinerary-day-side-footer ${
                index % 2 === 0 ? "itinerary-day-side-footer-right" : "itinerary-day-side-footer-left"
              }`}
            >
              <p>No.397, Nagammai Building, Dr. Nanjappa Road, Coimbatore &ndash; 641018</p>
              <p><strong>Phone:</strong> 0422 420 6066 &nbsp;|&nbsp; <strong>Mob:</strong> 93622 - 66666</p>
              <p><strong>E - Mail:</strong> info@aspireholidays.in &nbsp;|&nbsp; <strong>Web:</strong> www.aspireholidays.in</p>
            </footer>
          </section>
        );
      })}

      {/* POLICIES & TOTAL COST PAGES */}
      <article className="itinerary-paper">
        <table className="itinerary-pages" role="presentation">
          <thead><tr><td>
            <header className="itinerary-letterhead">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/aspire-holidays-logo.png" alt="Aspire Holidays" />
              <div className="itinerary-services">
                <p>Domestic &amp; International Tours</p>
                <p>Corporate, Family &amp; Honeymoon Tours</p>
                <p>Group &amp; Adventure Trips</p>
                <p>Ticketing, Passport &amp; Visa Services</p>
                {advisorName && <p><strong>Follow-up contact:</strong> {advisorName}</p>}
              </div>
            </header>
          </td></tr></thead>
          <tbody><tr><td>
            <div className="itinerary-document-body">
              {(() => {
                const pricing = getQuotationPricing(form);
                const formattedTotal = formatQuotationMoney(pricing.total, form.pricing_details.currency);
                return (
                  <div className="itinerary-price-pill">
                    <p className="itinerary-price-title">
                      Total Package Cost (After GST): {formattedTotal}
                    </p>
                    <p className="itinerary-price-sub">
                      {durationLine}{form.trip_details.adults ? ` · ${form.trip_details.adults} Adult(s)` : ""}{form.trip_details.children ? ` · ${form.trip_details.children} Child(ren)` : ""}
                    </p>
                  </div>
                );
              })()}

              {(inclusions.length > 0 || exclusions.length > 0) && (
                <div className="itinerary-inc-exc-grid">
                  <section className="itinerary-inc-exc-box is-inclusion">
                    <h2>Inclusion</h2>
                    {inclusions.length > 0 ? (
                      <ul className="itinerary-tri-list">
                        {inclusions.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-slate-500">No inclusions listed.</p>
                    )}
                  </section>
                  <section className="itinerary-inc-exc-box is-exclusion">
                    <h2>Exclusion</h2>
                    {exclusions.length > 0 ? (
                      <ul className="itinerary-tri-list">
                        {exclusions.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-slate-500">No exclusions listed.</p>
                    )}
                  </section>
                </div>
              )}

              <section className="itinerary-extra">
                <h2>Terms &amp; Conditions</h2>
                <p>
                  {form.terms_info.terms_conditions &&
                  !form.terms_info.terms_conditions.includes("Standard hotel check-in is 2:00 PM")
                    ? form.terms_info.terms_conditions
                    : "Tour Payment by Guest:\n• The guest will have to make the 50% payment for confirming the services.\n• The guest will have to make the full payment before tour departure.\n• Any Hike in visa fee/VFS fees or increases in government tax are not under the company's control. Therefore, any such additional charges shall be paid by the guest.\nPayments can be made by Cheque, Demand Draft, NEFT, RTGS or IMPS. Cheque/Demand Draft should be in favour of “ASPIRE TOURISM INDIA PVT. LTD.”"}
                </p>
              </section>

              <section className="itinerary-extra">
                <h2>Payment Mode &amp; Booking Policy</h2>
                {form.terms_info.booking_policy &&
                  !form.terms_info.booking_policy.includes("25% advance payment at the time of booking") && (
                    <p>{form.terms_info.booking_policy}</p>
                  )}
                {(() => {
                  const bank = getItineraryBankDetails(form);
                  return (
                    <table className="itinerary-bank-table">
                      <tbody>
                        <tr>
                          <th>Beneficiary Name</th>
                          <td>{bank.beneficiary_name}</td>
                        </tr>
                        <tr>
                          <th>Bank Name</th>
                          <td>{bank.bank_name}</td>
                        </tr>
                        <tr>
                          <th>Account No</th>
                          <td className="is-bold">{bank.account_no}</td>
                        </tr>
                        <tr>
                          <th>IFSC Code</th>
                          <td>{bank.ifsc_code}</td>
                        </tr>
                        <tr>
                          <th>Currency</th>
                          <td>{bank.currency}</td>
                        </tr>
                        <tr>
                          <th>Branch Address</th>
                          <td>{bank.branch_address}</td>
                        </tr>
                      </tbody>
                    </table>
                  );
                })()}
              </section>

              <section className="itinerary-extra">
                <h2>Cancellation Policy</h2>
                <p>
                  {form.terms_info.cancellation_policy &&
                  !form.terms_info.cancellation_policy.includes("30+ days prior to travel")
                    ? form.terms_info.cancellation_policy
                    : "• If the guest decides to cancel the tour for any reason whatsoever, then she/he shall give a written application to the company within a specified time limit along with the original receipt issued by the Company. Such cancellation will attract the cancellation charges stated hereunder.\n• Cancellation charges will be calculated on Gross Tour cost and the cancellation charges shall depend on the date of departure & the date of cancellation."}
                </p>
                <table className="itinerary-cancel-table">
                  <thead>
                    <tr>
                      <th>No of days Prior to Departure</th>
                      <th>% of Cancellation Charges</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>10 Days Before</td><td>25%</td></tr>
                    <tr><td>5 Days Before</td><td>50%</td></tr>
                    <tr><td>2 Days Before</td><td>75%</td></tr>
                    <tr><td>24 hrs. / No Show</td><td>100%</td></tr>
                  </tbody>
                </table>
                <div className="itinerary-cancel-signoff">
                  <div>*** Expecting your esteemed presence with us ***</div>
                  <div>THANK YOU!</div>
                </div>
              </section>

              {form.package_info.special_notes && (
                <section className="itinerary-extra">
                  <h2>Special Notes</h2>
                  <p>{form.package_info.special_notes}</p>
                </section>
              )}

              <footer className="itinerary-footer">
                <p>No.397, Nagammai Building, Dr. Nanjappa Road, Coimbatore &ndash; 641018</p>
                <p><strong>Phone:</strong> 0422 420 6066 &nbsp;|&nbsp; <strong>Mob:</strong> 93622 - 66666</p>
                <p><strong>E - Mail:</strong> info@aspireholidays.in &nbsp;|&nbsp; <strong>Web:</strong> www.aspireholidays.in</p>
              </footer>
            </div>
          </td></tr></tbody>
        </table>
      </article>

      {/* FEEDBACK / GOOGLE REVIEWS PAGE */}
      {form.package_info.show_feedback_page && (
      <section className="itinerary-brochure-page itinerary-brochure-back itinerary-feedback-page">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/feedback-page-bg.jpg?v=2"
          alt="What Our Travelers Say"
          className="itinerary-fb-bg"
        />
        {[
          {
            author: "Priya & Karthik",
            title: "A Great Way to Explore Goa",
            body: "Every transfer, hotel check-in, and sightseeing stop was smoothly coordinated. Our family had a stress-free holiday from start to finish.",
            style: { left: "13%", top: "28%", width: "35%", height: "28%" },
            small: false,
          },
          {
            author: "Ramesh Sundaram",
            title: "An Unforgettable Holiday",
            body: "Transparent pricing with zero hidden charges. The tour manager stayed in touch throughout and made the entire trip effortless.",
            style: { left: "52%", top: "28%", width: "35%", height: "28%" },
            small: false,
          },
          {
            author: "Lakshmi Narayanan",
            title: "Highly Recommended",
            body: "Comfortable hotels, clean vehicles, and well-paced sightseeing days. We will book again with Aspire Holidays.",
            style: { left: "7.5%", top: "59.5%", width: "26%", height: "23%" },
            small: true,
          },
          {
            author: "Arun Prakash",
            title: "Well-Organized Team",
            body: "Everything was delivered exactly as promised in the itinerary. Timely pickups and wonderful hospitality.",
            style: { left: "37%", top: "59.5%", width: "26%", height: "23%" },
            small: true,
          },
          {
            author: "Meena & Suresh",
            title: "Memorable Family Trip",
            body: "Thank you to Aspire Holidays for customizing our trip around our parents' comfort and kids' interests.",
            style: { left: "66.5%", top: "59.5%", width: "26%", height: "23%" },
            small: true,
          },
        ].map((review) => (
          <div
            key={review.author}
            className={`itinerary-fb-slot${review.small ? " is-sm" : ""}`}
            style={review.style}
          >
            <div className="itinerary-fb-slot-top">
              <p className="itinerary-fb-author">{review.author}</p>
              <p className="itinerary-fb-quote-title">&ldquo;{review.title}&rdquo;</p>
              <div className="itinerary-fb-stars">★★★★★</div>
            </div>
            <div className="itinerary-fb-slot-bottom">
              <p className="itinerary-fb-body">{review.body}</p>
            </div>
          </div>
        ))}
      </section>
      )}

      {/* FINAL PAGE: CLOSING BRAND PAGE */}
      <section className="itinerary-brochure-page itinerary-brochure-back itinerary-closing-page">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/closing-page.jpg"
          alt="Travel Beyond Boundaries with Aspire Holidays"
          className="itinerary-closing-full-img"
        />
      </section>
    </div>
  );
}
