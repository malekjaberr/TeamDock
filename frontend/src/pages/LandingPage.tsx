import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';

const features = [
  { title: 'Isolated workspaces', text: "Every workspace has its own members, projects and tasks. Nobody sees data from a workspace they don't belong to." },
  { title: 'Roles per workspace', text: 'Be an Owner in one workspace and a Member in another. Owners manage people, settings and archiving.' },
  { title: 'Projects that stay organized', text: 'Track status and deadlines, filter and search, and archive finished work instead of losing it.' },
  { title: 'Tasks with clear owners', text: 'Set priority and due dates, assign to teammates, and sort by what matters most.' },
  { title: 'Discussion on every task', text: 'Comment right where the work happens. Authors edit their own comments, owners can moderate.' },
  { title: 'Secure by design', text: 'Signed tokens, account lockout and rate limiting protect every sign-in.' },
];

const steps = [
  { n: '01', title: 'Create a workspace', text: 'Sign up and start your own space. You become its Owner automatically.' },
  { n: '02', title: 'Add your team', text: 'Add registered teammates by email and organize work into projects.' },
  { n: '03', title: 'Ship the work', text: 'Assign tasks, discuss in comments and move everything to Done.' },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center">
      <section className="flex max-w-3xl flex-col items-center gap-6 px-6 pt-20 text-center">
        <span className="rounded-full border border-ink-700 bg-ink-800 px-4 py-2 text-sm font-semibold text-accent-500">
          Workspaces · Projects · Tasks
        </span>
        <h1 className="font-display text-5xl font-bold leading-tight md:text-6xl">
          Your team's work, <span className="text-brand-500">docked</span> in one place.
        </h1>
        <p className="max-w-xl text-lg text-fg-muted">
          Create workspaces, invite teammates, organize projects and move tasks from Todo to Done,
          with comments and roles that keep every team's data separate.
        </p>
        <div className="flex flex-wrap justify-center gap-4 pt-2">
          <Link to="/register"><Button>Get started free</Button></Link>
          <Link to="/login"><Button variant="secondary">Sign in</Button></Link>
        </div>
      </section>

      <section id="features" className="w-full max-w-6xl px-6 pt-24">
        <h2 className="text-center font-display text-3xl font-bold md:text-4xl">
          Everything a team needs, nothing it doesn't
        </h2>
        <div className="grid gap-5 pt-10 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Card key={f.title} interactive className="flex flex-col gap-3">
              <h3 className="font-display text-xl font-bold">{f.title}</h3>
              <p className="leading-relaxed text-fg-muted">{f.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="how" className="grid w-full max-w-6xl gap-8 px-6 pt-20 md:grid-cols-3">
        {steps.map((s) => (
          <div key={s.n} className="flex flex-col gap-2">
            <span className="font-display text-5xl font-bold text-brand-500">{s.n}</span>
            <h3 className="font-display text-xl font-bold">{s.title}</h3>
            <p className="text-fg-muted">{s.text}</p>
          </div>
        ))}
      </section>

      <section className="mt-20 w-full max-w-6xl px-6">
        <div className="flex flex-col items-center gap-5 rounded-3xl bg-linear-to-br from-brand-500 to-brand-700 px-6 py-14 text-center">
          <h2 className="max-w-xl font-display text-3xl font-bold md:text-4xl">
            Ready to dock your team's work?
          </h2>
          <p className="text-white/80">Create your first workspace in under a minute.</p>
          <Link to="/register"><Button variant="secondary" className="bg-ink-950">Get started free</Button></Link>
        </div>
      </section>
    </div>
  );
}