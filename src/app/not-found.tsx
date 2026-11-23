import { Shell, Empty } from '@/components/Shell';
export default function NotFound() {
  return (
    <Shell>
      <section className="section container">
        <Empty title="Este caminho ainda não tem uma história.">
          Volte ao início ou explore as edições da OZQARA.
        </Empty>
        <p>
          <a href="/">Voltar ao início</a>
        </p>
      </section>
    </Shell>
  );
}
