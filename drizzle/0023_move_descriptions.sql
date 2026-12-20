-- Match both name and slug because renaming a move can leave its slug intact.
CREATE TEMP TABLE articles (slug TEXT PRIMARY KEY, name TEXT, description TEXT);
--> statement-breakpoint
INSERT INTO articles (slug, name, description) VALUES
('tuck-turn', 'Tuck Turn', 'In a tuck turn, the follower turns slightly inward, meets the leader’s hand in compression, then unwinds to the right. The follower can travel past the leader or return along the same path.'),

('dip', 'Dip', 'In a dip, one partner supports the other as they lean away from upright and return to standing. The lean can range from a slight tilt to a deep arc toward the floor.'),

('strut', 'Strut', 'A strut is a stylized walk down the slot with the follower in front and the leader close behind. A lifted knee or a swing of the foot accents each step.'),

('leader-strut', 'Leader Strut', 'In a leader strut, the leader walks ahead of the follower with pronounced, rhythmic steps. Both partners face the same direction, often matching each other’s stride.'),

('ride', 'Ride', 'In a ride, the leader walks around the follower while the follower pivots on one foot near the center of the circle.'),

('split', 'Split', 'A split is a low position with the legs extended in opposite directions. The dancer slides the feet apart on the way down and draws them back together to rise.'),

('roll-in-roll-out', 'Roll in roll out', 'The follower turns inward until the partners are close and facing the same direction. The follower then reverses the turn, unwinding until the partners face each other again.'),

('baseball-throw', 'Baseball throw', 'As the follower finishes an inside turn, the leader turns away and sweeps the connected hand over their own head and down behind their back. The arc resembles an overhand throw.'),

('telemark', 'Telemark', 'A telemark links two passes. The follower travels past the leader, often with an inside turn, then the leader passes the follower. The partners stay close as they exchange places.'),

('jordan-whip', 'Around the world', 'In Around the World, the follower circles the leader, crossing in front, passing behind the leader’s back and returning to the side where the loop began.'),

('double-inside-turn-to-dip', 'Double inside turn to dip', 'The follower completes two consecutive inside turns, then lowers into a supported dip as the partners come together.'),

('tina-belcher', 'Tina Belcher', 'Both partners line up facing the same direction, bend their knees and rest their hands on their thighs. They sit their hips back and pulse in place to the beat.'),

('shorty-george', 'Shorty George', 'The Shorty George is a traveling jazz step. Both knees bend to one side, then the other, as the weight shifts from foot to foot. The toes stay pointed forward.'),

('moon-walk', 'Moon walk', 'The moonwalk creates the illusion of walking forward while gliding backward. One heel lifts as the opposite foot slides back flat along the floor, then the feet trade roles.'),

('right-duck-to-dip', 'Right duck-to-dip', 'The follower turns right, ducks beneath the joined hands and flows into a supported lean. The turn and the dip form one continuous sweep.'),

('leader-ride', 'Leader ride', 'In a leader ride, the leader pivots near the center of a circle while the follower walks around the outside. The partners rotate together, with the follower covering the wider arc.'),

('right-barrel-roll', 'Right barrel roll', 'The leader turns to the right, dipping the head and shoulders under the joined hands as the follower passes. The leader rolls back upright as the partners change sides.'),

('monkey-bars', 'Monkey bars', 'Monkey bars is a traveling outside turn with a deep change of level. The follower moves from a lunge through a low squat into a lunge on the other side, then rises out of the turn.'),

('closed-position-tuck-turn', 'Closed position tuck turn', 'A closed position tuck turn begins with the leader’s arm around the follower’s back. The partners briefly check their motion together before the follower turns out to the right into open position.'),

('left-duck-to-dip', 'left duck-to-dip', 'The follower turns left and ducks beneath the joined hands. As the head clears the arm, the follower opens into a supported lean across the leader and then returns upright.'),

('telemark-with-leader-turn', 'telemark with leader turn', 'A telemark with leader turn adds a rotation to the second pass. After the follower travels past the leader, the leader passes the follower while turning under the joined hands.'),

('chest-press', 'Chest press', 'In a chest press, one dancer briefly places a palm on the partner’s upper chest. The contact accents a pause or a change of direction as the partners move apart.'),

('left-barrel-roll', 'Left Barrel Roll', 'The leader turns to the left and tilts the upper body beneath the joined hands. As the follower passes, the leader’s head and shoulders trace a low arc back up to standing.'),

('right-side-pass-with-leader-turn', 'Right Side Pass with leader turn', 'The follower travels straight down the slot on the leader’s right. The leader steps aside and turns under the joined hands as the follower passes, finishing face to face with the follower.'),

('double-compression', 'Double compression', 'Double compression gives a push two distinct pulses. The partners move toward each other, ease apart slightly, then compress a second time before opening out into stretch.');
--> statement-breakpoint
-- Freeze the target set and timestamp for both the history and current article.
-- Public preview snapshots replace all accounts with one placeholder.
CREATE TEMP TABLE article_edits AS
SELECT m.id, a.description, editor.id AS editor_id, unixepoch() * 1000 AS edited_at
FROM moves m
JOIN articles a ON a.slug = m.slug AND a.name = m.name
CROSS JOIN (
  SELECT id FROM users
  WHERE username = 'archivist' OR (username = 'preview' AND email = 'preview@example.invalid')
  ORDER BY username LIMIT 1
) editor
WHERE m.deleted = 0 AND trim(m.description) = '';
--> statement-breakpoint
INSERT INTO move_revisions
  (move_id, revision_no, name, description, aliases, tags, difficulty, editor_id, edit_summary, created_at)
SELECT m.id,
  (SELECT coalesce(max(revision_no), 0) + 1 FROM move_revisions WHERE move_id = m.id),
  m.name, e.description,
  (SELECT json_group_array(name) FROM move_aliases WHERE move_id = m.id),
  (SELECT json_group_array(t.name) FROM move_tags mt JOIN tags t ON t.id = mt.tag_id WHERE mt.move_id = m.id),
  m.difficulty, e.editor_id, 'Add brief move description', e.edited_at
FROM article_edits e JOIN moves m ON m.id = e.id;
--> statement-breakpoint
UPDATE moves SET description = e.description, updated_at = e.edited_at
FROM article_edits e WHERE moves.id = e.id;
--> statement-breakpoint
DROP TABLE article_edits;
--> statement-breakpoint
DROP TABLE articles;
