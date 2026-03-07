import { Link } from 'react-router-dom'

export const blogArticles = [
    {
        slug: 'improve-english-speaking-confidence',
        title: '5 Tips to Improve English Speaking Confidence',
        metaDescription:
            'Practical tips to improve your English speaking confidence. Learn how daily practice, conversation partners, and structured sessions help you speak more fluently.',
        publishDate: '2026-03-07',
        readTime: '5 min read',
        tags: ['Speaking', 'Confidence', 'Tips'],
        excerpt:
            'Speaking English confidently is one of the most common goals for learners. Here are five practical strategies that actually work.',
        content: (
            <>
                <p className="text-sm leading-7 text-slate-700">
                    Speaking English confidently is one of the most common goals for learners — and one of the hardest to reach through textbooks alone.
                    Confidence comes from practice, not perfection. Here are five strategies that help students speak more naturally and with less hesitation.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">1. Practice Speaking Every Day, Even Briefly</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Consistency matters more than duration. Even five minutes of speaking out loud — narrating what you are doing, summarizing a video,
                    or repeating a phrase — builds the muscle memory your brain needs to produce language smoothly. Try describing your morning routine
                    in English before checking your phone.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">2. Find a Conversation Partner or Tutor</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Speaking with another person forces you to listen, react, and think on your feet in ways that solo study cannot replicate.
                    A tutor provides gentle corrections and adapts the conversation to your level. If cost is a concern, look for affordable
                    options — some platforms offer sessions for less than a dollar.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">3. Focus on Communication, Not Grammar Perfection</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Many learners freeze because they are afraid of making mistakes. In real conversation, native speakers care about meaning, not
                    grammar accuracy. Let go of the need to form perfect sentences and focus on getting your point across. Grammar improves naturally
                    the more you speak.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">4. Listen Actively and Shadow Native Speakers</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Shadowing is a technique where you listen to a short phrase and immediately repeat it, copying the rhythm and intonation.
                    Podcasts, YouTube videos, and audiobooks are great sources. This trains your ear and your mouth at the same time,
                    building both comprehension and pronunciation.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">5. Record Yourself and Listen Back</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Recording yourself speaking — even just a voice memo on your phone — lets you hear patterns you would not notice in real time.
                    You might discover filler words, unclear pronunciation, or places where you hesitate. Reviewing recordings once a week can
                    accelerate your progress significantly.
                </p>

                <div className="mt-8 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
                    <h3 className="text-base font-semibold text-slate-900">Ready to practice speaking?</h3>
                    <p className="mt-1 text-sm text-slate-700">
                        Book an affordable 1-on-1 English conversation session or start with a free diagnostic to find the right tutor for your goals.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                        <Link to="/purchase-session" className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800">
                            Book a Session
                        </Link>
                        <Link to="/free-consultation" className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-900">
                            Free Diagnostic
                        </Link>
                    </div>
                </div>
            </>
        ),
    },
    {
        slug: 'ib-english-oral-assessment-prep',
        title: 'How to Prepare for IB English Oral Assessments',
        metaDescription:
            'Expert tips for preparing for IB English oral assessments. Learn how to structure your analysis, practice delivery, and build confidence for the IO and Individual Oral.',
        publishDate: '2026-03-07',
        readTime: '6 min read',
        tags: ['IB English', 'Exam Prep', 'Oral Assessment'],
        excerpt:
            'The IB English oral assessment tests both analytical thinking and spoken delivery. Here is how to prepare effectively.',
        content: (
            <>
                <p className="text-sm leading-7 text-slate-700">
                    The IB English Individual Oral (IO) is a significant part of your final grade. It tests your ability to analyse literary and non-literary texts
                    while presenting your ideas clearly and confidently. Preparation is about more than just studying the texts — it is about training
                    your ability to speak about them under timed conditions.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">Understand the Assessment Criteria</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    The IO is scored on knowledge and understanding, analysis, focus and organisation, and language. Understanding what examiners
                    are looking for helps you prioritise your preparation. Spend time with the rubric before you start practicing.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">Practice Your Delivery Out Loud</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Many students prepare notes but never practice speaking them. Reading your analysis silently is very different from delivering
                    it to a listener. Practice speaking your points into a timer — multiple times. Record yourself and listen for clarity, pacing,
                    and natural transitions.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">Build a Bank of Quotations</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Having short, memorable quotations ready to reference makes your analysis more convincing. For each text, choose 5-8 quotations
                    that you can connect to themes, techniques, or the global issue you have chosen for your IO.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">Simulate the Real Conditions</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Practice under timed conditions with someone listening. A tutor who can ask follow-up questions during the discussion portion
                    is especially helpful. This is the closest simulation to the real IO you can create outside of school.
                </p>

                <div className="mt-8 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
                    <h3 className="text-base font-semibold text-slate-900">Need help preparing for your IO?</h3>
                    <p className="mt-1 text-sm text-slate-700">
                        Our tutors have experience with IB English and can run practice sessions tailored to your texts and global issue.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                        <Link to="/purchase-session" className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800">
                            Book a Session
                        </Link>
                        <Link to="/tutors" className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-900">
                            Browse Tutors
                        </Link>
                    </div>
                </div>
            </>
        ),
    },
    {
        slug: 'conversation-practice-vs-textbook',
        title: 'Why Conversation Practice Beats Textbook Study for English Fluency',
        metaDescription:
            'Discover why real conversation practice is more effective than textbook study for building English fluency. Learn how speaking with a partner accelerates learning.',
        publishDate: '2026-03-07',
        readTime: '4 min read',
        tags: ['Conversation', 'Fluency', 'Learning'],
        excerpt:
            'Textbooks teach grammar rules, but fluency comes from speaking. Here is why conversation practice is the missing piece for most English learners.',
        content: (
            <>
                <p className="text-sm leading-7 text-slate-700">
                    Many English learners spend years studying grammar, vocabulary lists, and textbook exercises — yet still struggle to hold a natural
                    conversation. The gap between passive knowledge and active speaking ability is real, and it is one of the most frustrating barriers
                    to fluency.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">The Problem With Textbook-Only Study</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Textbooks are excellent for learning structure, but they teach you to recognise language, not produce it. Reading a grammar rule
                    does not mean you can apply it at speaking speed. Fluency requires your brain to access vocabulary and sentence patterns automatically,
                    which only happens through repeated oral practice.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">What Conversation Practice Does Differently</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    When you speak with another person, your brain is forced to process language in real time: understanding input, formulating responses,
                    managing turn-taking, and adjusting based on feedback. This active processing builds neural pathways that textbook study cannot.
                    Conversation practice trains you to think in English rather than translate from your native language.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">The Best Approach: Combine Both</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    The ideal learning strategy uses textbooks for structured input and conversation for output practice. Study a grammar point or
                    vocabulary set, then immediately use it in a speaking session. This cycle of input → practice → feedback is how lasting fluency
                    is built.
                </p>

                <div className="mt-8 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
                    <h3 className="text-base font-semibold text-slate-900">Start speaking today</h3>
                    <p className="mt-1 text-sm text-slate-700">
                        Book a low-cost conversation session and put your knowledge into practice with a real tutor.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                        <Link to="/purchase-session" className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800">
                            Book a Session
                        </Link>
                        <Link to="/free-consultation" className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-900">
                            Free Diagnostic
                        </Link>
                    </div>
                </div>
            </>
        ),
    },
    {
        slug: 'how-to-choose-english-tutor',
        title: 'How to Choose the Right English Tutor for You',
        metaDescription:
            'A practical guide to choosing the right English tutor. Learn what to look for in a tutor, how to match by timezone, and how to evaluate tutor quality.',
        publishDate: '2026-03-07',
        readTime: '5 min read',
        tags: ['Tutoring', 'Advice', 'Getting Started'],
        excerpt:
            'Not all tutors are the same. Here is what to consider when choosing an English tutor who fits your goals, schedule, and learning style.',
        content: (
            <>
                <p className="text-sm leading-7 text-slate-700">
                    Choosing the right tutor can make the difference between steady progress and frustrating stagnation. A good match is not just
                    about qualifications — it is about compatibility with your goals, schedule, and the way you prefer to learn.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">Define Your Goals First</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Before browsing tutor profiles, clarify what you want. Are you preparing for an exam like IB English? Do you want fluency
                    for business meetings? Or are you looking for general conversation confidence? Different tutors specialise in different areas,
                    and knowing your goal helps you filter effectively.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">Check Timezone and Availability</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Consistent scheduling is key to progress. Look for tutors whose availability overlaps with your preferred study time.
                    Timezone-aware platforms make this easier by showing you visual availability heatmaps so you can see at a glance who
                    is available when you can study.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">Look at Quality Indicators</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    Completed sessions, response rates, and student reviews are more reliable indicators than self-reported qualifications.
                    A tutor who has completed many sessions and responds quickly is more likely to be dependable and engaged.
                </p>

                <h2 className="mt-6 text-xl font-semibold text-slate-900">Start With a Low-Commitment Option</h2>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                    If possible, try a single session or free diagnostic before committing to a package. This lets you evaluate the tutor's
                    teaching style and communication without financial risk. A good tutor will make you feel comfortable and challenged at the
                    same time.
                </p>

                <div className="mt-8 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
                    <h3 className="text-base font-semibold text-slate-900">Find a tutor that fits</h3>
                    <p className="mt-1 text-sm text-slate-700">
                        Browse our tutor directory with timezone-aware availability, quality scores, and completed session data — or start with a free diagnostic.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                        <Link to="/tutors" className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800">
                            Browse Tutors
                        </Link>
                        <Link to="/free-consultation" className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-900">
                            Free Diagnostic
                        </Link>
                    </div>
                </div>
            </>
        ),
    },
]
