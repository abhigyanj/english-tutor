import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageIntro, SectionCard } from '../shared'
import { primaryButtonClassName, secondaryButtonClassName } from '../sharedUtils'
import { useDocumentMeta } from '../useDocumentMeta'

const faqItems = [
    {
        question: 'How much does English tutoring cost?',
        answer:
            'Our sessions start at just ¥100 (approximately $0.67 USD) for a full one-hour practice session. There are no hidden fees, subscriptions, or sign-up costs. You pay per session through a secure Stripe checkout.',
    },
    {
        question: 'How do I find the right English tutor for me?',
        answer:
            'Visit our Tutor Directory to browse all available tutors. You can filter by day and time to find tutors whose availability matches yours. Each tutor profile includes their timezone, quality score, completed sessions, response rate, and a weekly availability heatmap. You can also start with a free diagnostic to get a personalised recommendation.',
    },
    {
        question: 'Do I need to create an account?',
        answer:
            'No account is required. You can purchase a session, receive your session code via email, and start learning immediately. The process is intentionally simple — purchase, redeem, and complete.',
    },
    {
        question: 'What happens during a tutoring session?',
        answer:
            'Sessions are one-on-one English practice with a real tutor. Depending on your goals, you might work on speaking confidence, fluency, pronunciation, exam preparation, essay structure, or general speaking skills. Sessions are flexible and tailored to your needs.',
    },
    {
        question: 'Can I prepare for English proficiency exams with your tutors?',
        answer:
            'Yes! Many of our tutors have experience with various English exams (IELTS, TOEFL, etc.) and can help you prepare for speaking tests, essays, and other assessments. You can practice your spoken responses, get feedback on your analysis, and build confidence for timed delivery.',
    },
    {
        question: 'What is the free diagnostic?',
        answer:
            'The free diagnostic is a no-cost consultation where you share your current English level, goals, and what you find most challenging. Based on your answers, we provide a personalised recommendation for which tutor and session focus would work best for you. There is no obligation to purchase.',
    },
    {
        question: 'How does the referral programme work?',
        answer:
            'You can share your personal referral link with friends. When they visit the site through your link, you are credited as the referrer. Share your link from the homepage to help friends discover affordable English tutoring.',
    },
    {
        question: 'What payment methods do you accept?',
        answer:
            'We accept all major credit and debit cards, Apple Pay, and Stripe Link. All payments are securely processed through Stripe. We do not store any payment information on our servers.',
    },
    {
        question: 'Can I get a refund if I am not satisfied?',
        answer:
            'Yes. We offer a one-month satisfaction guarantee. If you are unsatisfied with your session, contact us within one month for a full refund or a replacement session. For technical issues or tutor contact failures, we also offer full refunds.',
    },
    {
        question: 'How do I become a tutor?',
        answer:
            'Visit the Join as Tutor page and submit your application. Anyone can sign up as a tutor, especially IB students looking for CAS hours! You will need to provide your name, timezone, email, a short bio, and your weekly availability. Applications are reviewed and you will be notified once approved. Many tutors join through university service or community volunteer programmes.',
    },
]

function FAQSchema() {
    const schemaData = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqItems.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    }

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
        />
    )
}

export function FAQPage() {
    useDocumentMeta(
        'FAQ — Frequently Asked Questions About English Tutoring',
        'FAQ',
        'Answers to common questions about English tutoring pricing, session format, exam preparation, tutor selection, refund policy, and how to get started.',
    )

    const [openIndex, setOpenIndex] = useState(null)

    useEffect(() => {
        return () => setOpenIndex(null)
    }, [])

    const toggleItem = (index) => {
        setOpenIndex((current) => (current === index ? null : index))
    }

    return (
        <div className="space-y-6">
            <FAQSchema />
            <PageIntro
                badge="Help Centre"
                title="Frequently Asked Questions"
                description="Find answers to common questions about our English tutoring sessions, pricing, tutors, and how everything works."
                actions={[
                    <Link key="purchase" className={primaryButtonClassName} to="/purchase-session">
                        Book a Session
                    </Link>,
                    <Link key="diagnostic" className={secondaryButtonClassName} to="/free-consultation">
                        Free Diagnostic
                    </Link>,
                ]}
            />

            <SectionCard title="Common Questions">
                <div className="space-y-2">
                    {faqItems.map((item, index) => {
                        const isOpen = openIndex === index
                        return (
                            <div
                                key={index}
                                className={`rounded-2xl border transition ${isOpen
                                    ? 'border-indigo-200 bg-indigo-50/50 shadow-sm'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                    }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => toggleItem(index)}
                                    className="flex w-full items-start justify-between gap-3 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 focus-visible:ring-offset-2 rounded-2xl"
                                    aria-expanded={isOpen}
                                    id={`faq-question-${index}`}
                                    aria-controls={`faq-answer-${index}`}
                                >
                                    <span className="text-sm font-semibold text-slate-900">{item.question}</span>
                                    <span
                                        className={`mt-0.5 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                                            }`}
                                        aria-hidden="true"
                                    >
                                        ▼
                                    </span>
                                </button>
                                {isOpen ? (
                                    <div
                                        id={`faq-answer-${index}`}
                                        role="region"
                                        aria-labelledby={`faq-question-${index}`}
                                        className="px-5 pb-4"
                                    >
                                        <p className="text-sm leading-7 text-slate-700">{item.answer}</p>
                                    </div>
                                ) : null}
                            </div>
                        )
                    })}
                </div>
            </SectionCard>

            <div className="grid gap-4 md:grid-cols-2">
                <SectionCard title="Still have questions?">
                    <p className="mb-4 text-sm leading-6 text-slate-600">
                        Our support team is happy to help with anything not covered here.
                    </p>
                    <Link className={primaryButtonClassName} to="/contact-us">
                        Contact Us
                    </Link>
                </SectionCard>
                <SectionCard title="Ready to start?">
                    <p className="mb-4 text-sm leading-6 text-slate-600">
                        Book your first session for just ¥100 or start with a free diagnostic to find the right tutor for you.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <Link className={primaryButtonClassName} to="/purchase-session">
                            Book a Session
                        </Link>
                        <Link className={secondaryButtonClassName} to="/free-consultation">
                            Free Diagnostic
                        </Link>
                    </div>
                </SectionCard>
            </div>
        </div>
    )
}
