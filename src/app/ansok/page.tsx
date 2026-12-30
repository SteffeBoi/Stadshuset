import { SiteHeader } from "../site-header";

export const instant = false;

export default function ApplyPage() {
  return (
    <>
      <SiteHeader />
      <main className="page-main">
        <div className="account-page-heading">
          <p className="eyebrow">Stadshuset</p>
          <h1>Jobba hos oss</h1>
        </div>
      </main>
    </>
  );
}
