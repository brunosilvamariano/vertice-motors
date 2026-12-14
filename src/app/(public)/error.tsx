"use client";
export default function PublicError({ reset }: { reset: () => void }) {
  return (
    <main
      id="conteudo"
      className="container"
      style={{ paddingBlock: 180, minHeight: "70vh" }}
    >
      <h1>Não foi possível consultar o estoque agora.</h1>
      <p style={{ marginBlock: 24 }}>Tente novamente em alguns instantes.</p>
      <button className="button" onClick={reset}>
        Consultar novamente
      </button>
    </main>
  );
}
