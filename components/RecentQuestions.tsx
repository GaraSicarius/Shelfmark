import type { ConversationSummary } from "@/data/api";

export default function RecentQuestions({
  conversations, onOpenConversation, onNewQuestion,
}: {
  conversations: ConversationSummary[];
  onOpenConversation: (id: string) => void;
  onNewQuestion: () => void;
}) {
  return (
    <div className="rail-section">
      <h2 className="rail-heading">Recent questions</h2>
      <ul className="rail-list">
        {conversations.slice(0, 8).map((c) => (
          <li className="rail-item" key={c.id}>
            <button
              type="button"
              className="rail-link"
              onClick={() => onOpenConversation(c.id)}
            >
              <span className="rail-name">{c.title ?? "Question"}</span>
            </button>
          </li>
        ))}
        {conversations.length === 0 ? (
          <li>
            <p className="rail-note">Questions you ask appear here.</p>
          </li>
        ) : null}
      </ul>
      <button type="button" className="btn ghost small" onClick={onNewQuestion}>
        New question
      </button>
    </div>
  );
}
