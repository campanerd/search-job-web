import { IconExternalLink, IconHeart, IconSparkles } from '@tabler/icons-react'
import { Button } from '../ui/Button'
import { Logo } from '../ui/Logo'
import { ScoreBadge } from '../ui/ScoreBadge'
import { TechTag } from '../ui/TechTag'
import styles from './Page.module.css'

const SWATCHES = [
  { name: 'Cobalto', token: '--cobalt-500', text: '--white' },
  { name: 'Amarelo', token: '--sun-400', text: '--sun-900' },
  { name: 'Coral', token: '--coral-400', text: '--ink' },
  { name: 'Menta', token: '--mint-400', text: '--mint-900' },
  { name: 'Lilás', token: '--lilac-400', text: '--lilac-900' },
  { name: 'Creme', token: '--cream', text: '--ink' },
  { name: 'Azul-noite', token: '--ink', text: '--cream' },
]

/** Vitrine do sistema visual: cores, fontes e componentes, para conferir tudo num lugar só. */
export function ShowcasePage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Logo size={44} withWordmark />
        <h1 className={styles.title}>Vitrine</h1>
        <p className={styles.lead}>
          As peças que formam o rumo. Toda tela nova usa estas cores, fontes e componentes.
        </p>
      </header>

      <section className={styles.section} aria-labelledby="cores">
        <h2 id="cores" className={styles.sectionTitle}>
          Cores
        </h2>
        <div className={styles.swatches}>
          {SWATCHES.map(({ name, token, text }) => (
            <div
              key={token}
              className={styles.swatch}
              style={{ background: `var(${token})`, color: `var(${text})` }}
            >
              <span>{name}</span>
              <span className={styles.swatchCode}>{token}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="fontes">
        <h2 id="fontes" className={styles.sectionTitle}>
          Fontes
        </h2>
        <div className={styles.type}>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)' }}>
            Bricolage Grotesque nos títulos
          </p>
          <p>DM Sans no texto: redonda, leve e fácil de ler em qualquer tamanho.</p>
          <p className={styles.mono}>JetBrains Mono nas tecnologias: Java, Spring, SQL</p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="botoes">
        <h2 id="botoes" className={styles.sectionTitle}>
          Botões
        </h2>
        <div className={styles.row}>
          <Button variant="primary" icon={<IconExternalLink size={18} />}>
            Candidatar
          </Button>
          <Button icon={<IconHeart size={18} />}>Salvar</Button>
          <Button variant="ai" icon={<IconSparkles size={18} />}>
            Responder com IA
          </Button>
          <Button variant="ghost">Cancelar</Button>
          <Button variant="primary" loading>
            Salvando
          </Button>
          <Button size="sm">Pequeno</Button>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="encaixe">
        <h2 id="encaixe" className={styles.sectionTitle}>
          Nota de encaixe
        </h2>
        <div className={styles.row}>
          <ScoreBadge score={86} size="lg" showLabel />
          <ScoreBadge score={64} size="lg" showLabel />
          <ScoreBadge score={41} size="lg" showLabel />
          <ScoreBadge score={null} size="lg" />
          <ScoreBadge score={81} />
          <ScoreBadge score={72} size="sm" />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="tecnologias">
        <h2 id="tecnologias" className={styles.sectionTitle}>
          Tecnologias
        </h2>
        <div className={styles.row}>
          <TechTag name="Java" status="have" />
          <TechTag name="Spring" status="have" />
          <TechTag name="Kafka" status="missing" />
          <TechTag name="Quarkus" status="unknown" />
        </div>
      </section>
    </div>
  )
}
