import { SiteHeader } from "../site-header";

export const instant = false;

export default function NewsPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="account-page-heading">
          <p className="eyebrow">Stadshuset</p>
          <h1>Senaste nytt</h1>
        </div>
      </main>
    </>
  );
}
