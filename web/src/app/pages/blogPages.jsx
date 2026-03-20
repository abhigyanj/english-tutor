import { Link, useParams } from 'react-router-dom'
import { PageIntro, SectionCard } from '../shared'
import { primaryButtonClassName, secondaryButtonClassName } from '../sharedUtils'
import { useDocumentMeta } from '../useDocumentMeta'
import { blogArticles } from '../blogData.jsx'

export function BlogListPage() {
    useDocumentMeta(
        'Blog — English Learning Tips & Resources',
        'Free English learning tips, practice advice, IB English preparation guides, and resources to improve your spoken English. Updated regularly.',
    )

    return (
        <div className="space-y-6">
            <PageIntro
                badge="Resources"
                title="English Learning Blog"
                description="Practical tips, study strategies, and insights to help you improve your English speaking, prepare for exams, and get the most from tutoring sessions."
                actions={[
                    <Link key="purchase" className={primaryButtonClassName} to="/purchase-session">
                        Book a Session
                    </Link>,
                    <Link key="diagnostic" className={secondaryButtonClassName} to="/free-consultation">
                        Free Diagnostic
                    </Link>,
                ]}
            />

            <div className="grid gap-5 md:grid-cols-2">
                {blogArticles.map((article) => (
                    <Link
                        key={article.slug}
                        to={`/blog/${article.slug}`}
                        className="group rounded-3xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                    >
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                            <time dateTime={article.publishDate} className="font-medium text-slate-500">{article.publishDate}</time>
                            <span className="text-slate-300">•</span>
                            <span className="font-medium text-slate-500">{article.readTime}</span>
                        </div>
                        <h2 className="mt-3 text-lg font-semibold tracking-tight text-slate-900 group-hover:text-indigo-700 transition-colors">
                            {article.title}
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-slate-600">{article.excerpt}</p>
                        <div className="mt-4 flex flex-wrap gap-1.5">
                            {article.tags.map((tag) => (
                                <span key={tag} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                                    {tag}
                                </span>
                            ))}
                        </div>
                        <p className="mt-4 text-sm font-semibold text-indigo-600 group-hover:text-indigo-800 transition-colors">
                            Read more →
                        </p>
                    </Link>
                ))}
            </div>
        </div>
    )
}

export function BlogArticlePage() {
    const { slug } = useParams()
    const article = blogArticles.find((a) => a.slug === slug)

    useDocumentMeta(
        article ? article.title : 'Article Not Found',
        article ? article.metaDescription : 'The requested blog article could not be found.',
    )

    if (!article) {
        return (
            <div className="space-y-6">
                <PageIntro
                    title="Article not found"
                    description="The blog article you are looking for does not exist."
                    actions={[
                        <Link key="blog" className={primaryButtonClassName} to="/blog">
                            Back to Blog
                        </Link>,
                    ]}
                />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur sm:p-8">
                <Link to="/blog" className="text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors">
                    ← Back to Blog
                </Link>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                    <time dateTime={article.publishDate} className="font-medium text-slate-500">{article.publishDate}</time>
                    <span className="text-slate-300">•</span>
                    <span className="font-medium text-slate-500">{article.readTime}</span>
                    {article.tags.map((tag) => (
                        <span key={tag} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                            {tag}
                        </span>
                    ))}
                </div>
                <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{article.title}</h1>
            </div>

            <SectionCard title="">
                <article className="prose-sm">
                    {article.content}
                </article>
            </SectionCard>

            <div className="flex flex-wrap gap-3">
                <Link className={secondaryButtonClassName} to="/blog">
                    ← More Articles
                </Link>
                <Link className={primaryButtonClassName} to="/purchase-session">
                    Book a Session
                </Link>
            </div>
        </div>
    )
}
