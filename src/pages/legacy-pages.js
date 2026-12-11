export async function getServerSideProps() {
  return {
    props: {
      renderedAt: new Date().toISOString(),
      runtime: process.version,
    },
  };
}

export default function LegacyPages({ renderedAt, runtime }) {
  return (
    <main>
      <h1>Pages Router check</h1>
      <p>Rendered at {renderedAt}</p>
      <p>Runtime {runtime}</p>
      <a href="/">Return home</a>
    </main>
  );
}
