CREATE TABLE articles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  visibility TEXT NOT NULL CHECK (visibility IN ('public', 'subscriber')),
  status TEXT NOT NULL CHECK (status IN ('published', 'draft')),
  body TEXT NOT NULL
);
CREATE TABLE usage_events (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  article_id TEXT NOT NULL REFERENCES articles(id)
);
INSERT INTO articles VALUES
 ('public-brief', 'Incident readiness briefing', 'public', 'published', 'Assign an incident owner and rehearse escalation.'),
 ('subscriber-guide', 'Continuity planning guide', 'subscriber', 'published', 'Run a quarterly tabletop exercise and log follow-up actions.'),
 ('draft-preview', 'Draft procurement preview', 'public', 'draft', 'DRAFT-FIXTURE-MARKER');
