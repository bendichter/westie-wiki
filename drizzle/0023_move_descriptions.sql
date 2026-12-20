-- Match both name and slug because renaming a move can leave its slug intact.
CREATE TEMP TABLE articles (slug TEXT PRIMARY KEY, name TEXT, description TEXT);
--> statement-breakpoint
INSERT INTO articles (slug, name, description) VALUES
('tuck-turn', 'Tuck Turn', 'A tuck turn starts with a small wind-up. The follower turns slightly inward, meets the leader’s hand in compression, then unwinds to the right. The brief check just before the turn gives the tuck its distinctive rhythm.

Watch the joined hands in [Thibault Ramirez and Torri Smith Zzaoui’s dance](/dances/thibault-ramirez-torri-smith-zzaoui-the-open-swing-dance-championships-2022?clip=248). The follower can travel past the leader or return along the same path. In their [Sugar Tuck lesson](https://www.youtube.com/watch?v=ivvl2xtYyBo&t=38s), Thibault and Nicole Ramirez show the second version. Nicole demonstrates how she meets the raised hand before turning out.'),

('dip', 'Dip', 'In a dip, one partner lowers or tilts away from upright while the other provides support. The change in level can be as small as a soft bend of the knees or as dramatic as a long, low arc.

In [Thibault Ramirez and Tren Veal’s example](/dances/thibault-ramirez-tren-veal-swing-fling-2024?clip=223), Tren turns into Thibault’s support, sweeps her torso almost parallel to the floor, then comes upright again. The recovery completes the shape. Deep performance dips call for prior agreement and practice together.'),

('strut', 'Strut', 'A strut turns a walk down the slot into a musical accent. The follower walks ahead of the leader, giving each step a distinct shape through the lift of the knee and the way the foot swings forward.

In [KP Rutland and Bryn Anderson’s dance](/dances/kp-rutland-bryn-anderson-madjam-2024?clip=54), Bryn lets her arms trail behind her as KP follows in her tracks. A few beats later they trade places for a [[Leader Strut]].'),

('leader-strut', 'Leader Strut', 'In a leader strut, the leader takes the front spot in a traveling walk. Both partners face the same way, so the follower can echo the leader’s rhythm from just behind.

Watch [KP Rutland step ahead of Bryn Anderson](/dances/kp-rutland-bryn-anderson-madjam-2024?clip=55). His feet cross closely as his arms open out behind him. Compare the length and timing of his steps with [Bryn’s strut just before the switch](/dances/kp-rutland-bryn-anderson-madjam-2024?clip=54).'),

('ride', 'Ride', 'In a ride, the leader walks a curved path around the follower. The follower pivots over one supporting foot, so the couple can turn quite far while the follower stays almost in place.

Compare the distance [Arjay Centeno and Bryn Anderson](/dances/arjay-centeno-bryn-anderson-liberty-swing-2024?clip=209) travel with their feet. Arjay covers the outside of the circle while Bryn turns near its center. In [West Coast Swing Online’s breakdown](https://www.youtube.com/watch?v=Zdbsp22iGkQ&t=13s), Brian B and Megan show how the walking partner keeps that rotation going.'),

('split', 'Split', 'A split opens the legs in opposite directions as the dancer sinks toward the floor. In a dance, the slide into the shape and the gathering of the legs on the way out can take up as much music as the split itself.

Watch [Torri Smith Zzaoui rise from a split with Thibault Ramirez](/dances/thibault-ramirez-torri-smith-zzaoui-the-open-swing-dance-championships-2022?clip=262), then compare [Tren Veal’s low slide](/dances/thibault-ramirez-tren-veal-swing-fling-2024?clip=220) on the way into a duck and dip. These are performance variations. The depth depends on the dancer’s own range of motion.'),

('roll-in-roll-out', 'Roll in roll out', 'The follower turns inward until the partners are close and facing much the same direction. The follower then reverses the rotation, unwinding along the same path until the partners face each other again.

Watch the space between [Tren Veal and Thibault Ramirez](/dances/thibault-ramirez-tren-veal-swing-fling-2024?clip=216) close and reopen. In [Brian B and Megan’s lesson](https://www.youtube.com/watch?v=GqekelxuH9Y&t=89s), the leader’s right hand stays connected to the follower’s left. That connection wraps across the follower’s shoulders on the way in and opens on the way out.'),

('baseball-throw', 'Baseball throw', 'The baseball throw takes its name from the leader’s arm motion. As the follower finishes an inside turn, the leader turns away and the connected hand sweeps over the leader’s own head and down behind the back.

[Brian B and Megan](https://www.youtube.com/watch?v=r7tc-02fAg0&t=246s) break down a cross-hand version. Watch how close the partners get before the hand slides free. At full speed, follow the same overhand arc in [Christopher Dumond and Alexis Garrish’s dance](/dances/christopher-dumond-alexis-garrish-jack-jill-o-rama-2026?clip=146).'),

('telemark', 'Telemark', 'A West Coast Swing telemark links two passes. First the follower travels past the leader, often with an inside turn. Then the leader travels past the follower while the partners stay close, carrying the motion straight into the second pass.

In [Cassie and Alicia’s breakdown for Nerdy WCS](https://www.youtube.com/watch?v=UMKXwBNbNVo&t=71s), watch who is moving down the slot and who is making room. [PJ Turner and Nicole Ramirez](/dances/pj-turner-nicole-ramirez-summer-hummer-2024?clip=129) repeat the exchange in a double telemark at Summer Hummer.'),

('jordan-whip', 'Around the world', 'In Around the World, the follower traces a loop around the leader. The follower crosses in front, passes behind the leader’s back and comes into view again on the side where the trip began.

Follow [Tren Veal’s path around Thibault Ramirez](/dances/thibault-ramirez-tren-veal-swing-fling-2024?clip=225). The hand connection changes as she goes behind him. The easiest part to miss is how the last curve of her loop flows straight into another pass.'),

('double-inside-turn-to-dip', 'Double inside turn to dip', 'Two inside turns lead directly into a supported dip. The follower keeps rotating in the same direction through both turns, then changes level as the partners come together.

In [Thibault Ramirez and Tatiana Mollmann’s Budafest dance](/dances/thibault-ramirez-tatiana-mollmann-budafest-2024?clip=136), the quick turns give way to a low, seated shape. Tatiana’s torso forms a diagonal across Thibault’s wide stance before she rises. The contrast in speed makes the dip stand out.'),

('tina-belcher', 'Tina Belcher', 'The Tina Belcher is a comic break in the dance. Both partners bend their knees, sit their hips back and pulse to the beat with their hands resting on their thighs.

[KP Rutland and Bryn Anderson](/dances/kp-rutland-bryn-anderson-summer-hummer-2024?clip=153) line up one behind the other at Summer Hummer. For a few beats they stop traveling altogether. The joke lands when both dancers settle into the same exaggerated pose and match each small bounce.'),

('shorty-george', 'Shorty George', 'The Shorty George is a traveling jazz step with a side-to-side bend in the knees. Both knees angle the same way on each step, then switch sides together as the weight changes feet.

In [Robert Royston’s demonstration](https://www.youtube.com/watch?v=fAcBBxrpx-4&t=18s), a [[Kick Ball Change]] sets up the walk. [Watch his feet](https://www.youtube.com/watch?v=fAcBBxrpx-4&t=39s) as one knee folds behind the other. His toes keep pointing forward even as his knees swing from side to side. His downward-pointing fingers echo that motion.'),

('moon-walk', 'Moon walk', 'The moonwalk creates the illusion of walking forward while gliding backward. One heel lifts as the opposite foot slides back along the floor. The feet trade jobs before the next slide, keeping the body moving smoothly.

In [Ben Morris and Torri Zzaoui’s dance](/dances/ben-morris-torri-zzaoui-swingtzerland-2017?clip=173), watch Torri’s feet first, then replay the clip looking at her shoulders. The alternating action below the knees almost disappears from view above the waist.'),

('right-duck-to-dip', 'Right duck-to-dip', 'A right duck-to-dip joins a rightward turn under the connected arm to a supported lean. The follower lowers the head to clear the arm and continues into the dip in one sweep.

[Thibault Ramirez and Torri Smith Zzaoui](/dances/thibault-ramirez-torri-smith-zzaoui-the-open-swing-dance-championships-2022?clip=246) stretch out the low part of the movement with a drag. Compare [their leftward version](/dances/thibault-ramirez-torri-smith-zzaoui-the-open-swing-dance-championships-2022?clip=241) earlier in the same dance. Watch the direction Torri turns as she ducks, since the final lean alone can look much the same.'),

('leader-ride', 'Leader ride', 'In a leader ride, the leader turns near the center of a circle while the follower travels around the outside. The partners exchange the paths they would ordinarily take in a [[Ride]].

Watch [Robert Royston and Larisa Tingle](/dances/robert-royston-larisa-tingle-swing-fling-2024?clip=185) at Swing Fling. Robert’s feet stay in a small area while Larisa covers a wider arc. Their upper bodies open away from each other as they rotate together.'),

('right-barrel-roll', 'Right barrel roll', 'In this right barrel roll, the leader turns to the right with the upper body tilted under the joined hands. The follower keeps traveling through the pass while the leader dips a shoulder and rolls back upright.

In [Thibault Ramirez and Tren Veal’s example](/dances/thibault-ramirez-tren-veal-swing-fling-2024?clip=229), follow Thibault’s head as it passes under the connection. Compare the shoulder that goes under first with his [[Left Barrel Roll]].'),

('monkey-bars', 'Monkey bars', 'Monkey bars is a traveling outside turn with a pronounced change of level. The follower moves from a lunge through a low squat, shifts into a lunge on the other side and rises out of the turn.

In [OTown Swing’s lesson](https://www.youtube.com/watch?v=S9vH3m1WTGI&t=25s), Lecie Langille and Kyle Hebert show how the partners connect closer to the upper arms while the follower carries their own weight. Watch [Chantelle Pianetta and Joel Torgeson](/dances/chantelle-pianetta-joel-torgeson-easter-swing-2023?clip=195) carry the low sweep across the slot.'),

('closed-position-tuck-turn', 'Closed position tuck turn', 'A closed position tuck turn begins with the leader’s arm around the follower’s back. The partners briefly check their forward motion together before the follower turns out to the right and the space between them opens.

Watch [Thibault Ramirez and Torri Smith Zzaoui](/dances/thibault-ramirez-torri-smith-zzaoui-the-open-swing-dance-championships-2022?clip=254) move from close contact into the turn. In [OTown Swing’s syncopated variation](https://www.youtube.com/watch?v=zxxt0934ZbU&t=41s), Lecie and Bryan accent the stop on count three. They also show the tuck without joining the other hands.'),

('left-duck-to-dip', 'left duck-to-dip', 'In a left duck-to-dip, the follower turns left and ducks beneath the arm connection. As the head clears the arm, the follower opens into a supported lean across the leader and then returns upright.

[Torri Smith Zzaoui and Thibault Ramirez](/dances/thibault-ramirez-torri-smith-zzaoui-the-open-swing-dance-championships-2022?clip=241) finish the lean by folding back in close together. For a slower look at the transition from an inside turn into a duck and dip, see [Rising Tide Swing Dance Studio’s right-to-right handhold variation](https://www.youtube.com/watch?v=oHlG5me0nBg&t=58s).'),

('telemark-with-leader-turn', 'telemark with leader turn', 'A telemark with leader turn adds a rotation to the second half of the exchange. After the follower passes, the leader travels through and turns under the raised hand on the way out.

Start with [Nerdy WCS’s two-pass breakdown](https://www.youtube.com/watch?v=UMKXwBNbNVo&t=71s) of the [[Telemark]]. Then watch [Thibault Ramirez and Tren Veal](/dances/thibault-ramirez-tren-veal-swing-fling-2024?clip=227). The hand stays high long enough for Thibault to bring his head underneath as he changes places with Tren.'),

('chest-press', 'Chest press', 'A chest press uses a brief palm contact on a partner’s upper chest to punctuate a change of direction. The hand gives the audience a clear visual cue for the moment the traveling dancer stops or moves away.

In [Victoria Henk and Maxime Zzaoui’s dance](/dances/maxime-zzaoui-victoria-henk-swingtzerland-2017?clip=236), Victoria turns toward Maxime and places her palm on his chest. He opens his arms and lifts them in a playful response. This kind of contact depends on both partners being comfortable with it.'),

('left-barrel-roll', 'Left Barrel Roll', 'In this left barrel roll, the leader turns left and inclines the upper body to pass beneath the joined hands. The follower travels past while the leader’s head and shoulders trace a low arc back up to standing.

Watch [Thibault Ramirez and Torri Smith Zzaoui](/dances/thibault-ramirez-torri-smith-zzaoui-the-open-swing-dance-championships-2022?clip=244) change sides at The Open. Torri passes behind Thibault just as his head goes under the connection. Compare [his rightward roll with Tren Veal](/dances/thibault-ramirez-tren-veal-swing-fling-2024?clip=229).'),

('right-side-pass-with-leader-turn', 'Right Side Pass with leader turn', 'The follower travels down the slot on the leader’s right. The leader steps out of the way, then turns under the joined hands as the follower goes by. Both partners finish facing each other again.

[Thibault and Nicole Ramirez](https://www.youtube.com/watch?v=wIiKVYFA10I&t=36s) show the underlying [[Right Side Pass]]. Watch how Thibault clears a straight path for Nicole. In [EastonSwing’s variation](https://www.youtube.com/watch?v=w6eH9BtdF4k&t=456s), follow the raised hand through the second pass to see where the leader fits in the extra turn.'),

('double-compression', 'Double compression', 'Double compression gives a push two distinct pulses. The partners move toward each other, soften to absorb the approach, ease apart just enough to come together again, then open out into stretch.

[Thibault and Nicole Ramirez’s Sugar Push lesson](https://www.youtube.com/watch?v=mM86VQ_hViw&t=172s) shows how a single compression redirects the follower. In [Thibault Ramirez and Torri Smith Zzaoui’s dance](/dances/thibault-ramirez-torri-smith-zzaoui-the-open-swing-dance-championships-2022?clip=256), look for two changes of pressure in quick succession as they shift from facing each other to standing side by side.');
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
  m.difficulty, e.editor_id, 'Add move description with video references', e.edited_at
FROM article_edits e JOIN moves m ON m.id = e.id;
--> statement-breakpoint
UPDATE moves SET description = e.description, updated_at = e.edited_at
FROM article_edits e WHERE moves.id = e.id;
--> statement-breakpoint
DROP TABLE article_edits;
--> statement-breakpoint
DROP TABLE articles;
