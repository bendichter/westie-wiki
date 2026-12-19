"use client";

import { useActionState, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  addAnnotation,
  deleteAnnotation,
  updateAnnotation,
  type AnnotationFormState,
} from "@/lib/actions/dances";
import { resolveMoveName, type MoveOption } from "@/lib/move-match";
import { youtubeWatchUrl } from "@/lib/youtube";
import { formatTimestamp } from "@/lib/time";
import { CoverageBar } from "./CoverageBar";
import { JoinCallout } from "./JoinPrompt";
import { MoveCombobox } from "./MoveCombobox";
import { ClipLoopControls, PlayerBox, StartEndFields } from "./LoopControls";
import { VerifyToMarkNotice } from "./VerifyEmailBanner";
import { useActiveClips } from "./useActiveClips";
import { useYouTubeLoop } from "./useYouTubeLoop";
import { FormError, inputClass, Input, PrimaryButton } from "./ui";

export type AnnotationItem = {
  id: number;
  startSec: number;
  endSec: number | null;
  note: string | null;
  variantId: number | null;
  handholdId: number | null;
  handholdName: string | null;
  addedBy: number;
  addedByName: string;
  move: { slug: string; name: string };
};

export function DanceAnnotator({
  danceId,
  youtubeId,
  annotations,
  moveOptions,
  variantsByMove,
  handholds,
  currentUserId,
  currentUserIsAdmin = false,
  needsVerification = false,
  startMarking = false,
  initialClipId = null,
}: {
  danceId: number;
  youtubeId: string;
  annotations: AnnotationItem[];
  moveOptions: MoveOption[];
  variantsByMove: Record<string, { id: number; name: string }[]>;
  handholds: { id: number; name: string }[];
  /** Set only for accounts that can save marks (logged in with a confirmed email). */
  currentUserId: number | null;
  currentUserIsAdmin?: boolean;
  /** Logged in, but the email isn't confirmed yet, so marks can't be saved. */
  needsVerification?: boolean;
  /** Open the marking panel on load (arriving from signup or email confirmation). */
  startMarking?: boolean;
  initialClipId?: number | null;
}) {
  const moveInputRef = useRef<HTMLInputElement>(null);
  const playerWrapRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [moveName, setMoveName] = useState("");
  const [variantId, setVariantId] = useState("");
  const [handholdId, setHandholdId] = useState("");
  const [note, setNote] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [removing, setRemoving] = useState(false);
  // the panel starts open for anyone who can mark, so the form is the first
  // thing they see, and on an unmapped dance, where marking is the whole
  // point; logged-out watchers of a mapped dance get it folded away
  const [panelOpen, setPanelOpen] = useState(
    currentUserId != null || annotations.length === 0 || startMarking
  );

  const yt = useYouTubeLoop({ videoId: youtubeId });
  const { playerReady, playerRef } = yt;

  // arriving from a move page's clip thumbnail: cue that clip
  // into the form and player once, as soon as the player is ready
  const initialClipLoaded = useRef<number | null>(null);
  useEffect(() => {
    if (!playerReady || initialClipLoaded.current === initialClipId || initialClipId == null) return;
    const target = annotations.find((a) => a.id === initialClipId);
    if (!target) return;
    initialClipLoaded.current = initialClipId;
    // start looping the linked clip right away
    if (currentUserId) loadAnnotation(target, 1);
    else loadClip(target, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerReady, initialClipId, annotations]);

  const [selectedId, setSelectedId] = useState(initialClipId);
  const [speed, setSpeed] = useState(1);
  const timeline = useRef<HTMLOListElement>(null);
  // every annotation whose segment contains the playhead lights up
  const activeIds = useActiveClips(playerRef, playerReady, annotations);
  const selected = annotations.findIndex(a => a.id === selectedId);
  const active = annotations.findLastIndex(a => activeIds.has(a.id));
  const index = selected >= 0 && (yt.loopRate || activeIds.has(selectedId!)) ? selected
    : active >= 0 ? active : Math.max(0,selected);
  const current = annotations[index];

  // Scroll the list alone so playback never pulls the page away from the user.
  useEffect(() => {
    const list = timeline.current;
    if (!list || active < 0) return;
    const row = list.children[index] as HTMLElement;
    list.scrollTop = row.offsetTop - (list.clientHeight-row.offsetHeight)/2;
  }, [index,active]);

  useEffect(() => {
    if (playerReady && !yt.loopRate) playerRef.current?.setPlaybackRate(speed);
  }, [speed,playerReady,playerRef,yt.loopRate]);

  function changeSpeed(rate: number) {
    setSpeed(rate);
    if (yt.loopRate) yt.setLoopRate(rate);
  }

  function navigateMove(delta: number) {
    const target = annotations[index+delta];
    if (!target || !playerReady) return;
    setSelectedId(target.id);
    if (currentUserId) {
      // Practice navigation must not replace a contributor's draft.
      yt.setLoopRate(null);
      yt.jumpTo(target.startSec);
    } else {
      yt.loadSegment(target.startSec,target.endSec ?? annotations[index+delta+1]?.startSec ?? null,yt.loopRate);
    }
  }

  function togglePractice() {
    if (yt.loopRate) { yt.setLoopRate(null); return; }
    if (currentUserId) {
      if (yt.canLoop) yt.setLoopRate(speed);
    } else if (current) {
      setSelectedId(current.id);
      yt.loadSegment(current.startSec,current.endSec ?? annotations[index+1]?.startSec ?? null,speed);
    }
  }
  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (!current || !playerReady || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
      (e.target instanceof HTMLElement && e.target.closest("input,textarea,select,[contenteditable]"))) return;
    switch(e.key) {
      case "ArrowLeft": navigateMove(-1); break;
      case "ArrowRight": navigateMove(1); break;
      case "l": togglePractice(); break;
      case "[": changeSpeed(Math.max(0.25,speed/2)); break;
      case "]": changeSpeed(Math.min(1,speed*2)); break;
      default: return;
    }
    e.preventDefault();
  });
  useEffect(()=>{
    const handle = (e: KeyboardEvent) => shortcut(e);
    window.addEventListener("keydown",handle);
    return ()=>window.removeEventListener("keydown",handle);
  },[]);
  const moveLabels = useMemo(
    () => Object.fromEntries(annotations.map((a) => [a.id, a.move.name])),
    [annotations]
  );

  // offer to document a move the wiki doesn't know yet (a different
  // capitalization or an alias of an existing move resolves to it, the same
  // way the server does when saving)
  const trimmedMoveName = moveName.trim();
  const resolvedMoveName = resolveMoveName(moveOptions, moveName);
  const isUnknownMove = trimmedMoveName.length >= 2 && resolvedMoveName == null;
  const moveVariants = resolvedMoveName ? (variantsByMove[resolvedMoveName] ?? []) : [];

  function clearForm() {
    formRef.current?.reset();
    yt.setStart("");
    yt.setEnd("");
    setMoveName("");
    setVariantId("");
    setHandholdId("");
    setNote("");
    setEditingId(null);
    yt.setLoopRate(null);
  }

  const [state, formAction, pending] = useActionState<AnnotationFormState, FormData>(
    async (prev, formData) => {
      const result = editingId != null
        ? await updateAnnotation(prev, formData)
        : await addAnnotation(prev, formData);
      if (result.success) {
        // reset for the next move; keep the tape rolling
        clearForm();
        moveInputRef.current?.focus();
      }
      return result;
    },
    { error: null }
  );

  /** Delete the annotation currently loaded in the edit form (owner only). */
  async function removeEditingAnnotation() {
    if (editingId == null || removing) return;
    setRemoving(true);
    try {
      const fd = new FormData();
      fd.set("videoId", String(editingId));
      await deleteAnnotation(fd);
      clearForm();
    } finally {
      setRemoving(false);
    }
  }

  /**
   * Load an annotation's segment into the clip controls (and cue the player to
   * it). Pass a rate to start looping it immediately (needs an end time).
   */
  function loadClip(a: AnnotationItem, loop: number | null = null) {
    setSelectedId(a.id);
    yt.loadSegment(a.startSec, a.endSec, loop);
    const player = playerWrapRef.current?.getBoundingClientRect();
    const controls = controlsRef.current?.getBoundingClientRect();
    // the controls are out of sight when the reader has scrolled down the
    // timeline past them (on phones they slide under the pinned player)
    const controlsHidden = !!player && !!controls && controls.top < Math.max(player.bottom, 0) - 1;
    if (currentUserId) {
      // someone who can mark tapped a move to edit it: show them the form
      setPanelOpen(true);
      if (controlsHidden) controlsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      // a watcher keeps their place in the timeline; opening a panel above
      // them would only shove the list down
      // Fine adjustment is opt-in for viewers.
      // where the player isn't pinned, bring it back into view so the clip
      // doesn't play off-screen
      if (player && player.top < 0) playerWrapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  /** Load an annotation into the form for editing (and cue the player to it). */
  function loadAnnotation(a: AnnotationItem, loop: number | null = null) {
    setEditingId(a.id);
    setMoveName(a.move.name);
    setVariantId(a.variantId != null ? String(a.variantId) : "");
    setHandholdId(a.handholdId != null ? String(a.handholdId) : "");
    setNote(a.note ?? "");
    loadClip(a, loop);
  }

  // start/end inputs and the loop buttons are shared between the logged-in
  // annotation form and the logged-out clip panel
  const startEndFields = (
    <StartEndFields
      idPrefix="annotate"
      withFormNames
      start={yt.start}
      end={yt.end}
      onStartChange={yt.setStart}
      onEndChange={yt.setEnd}
      onCaptureStart={yt.captureStart}
      onCaptureEnd={yt.captureEnd}
      playerReady={playerReady}
    />
  );

  const clipLoopControls = (
    <ClipLoopControls loopRate={yt.loopRate} setLoopRate={yt.setLoopRate} canLoop={yt.canLoop} />
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] lg:gap-x-6">
      {/* on phones the player stays pinned to the top while the timeline
          scrolls under it; it is a direct child of the grid so it stays
          pinned for the whole timeline, not just the controls */}
      <div
        ref={playerWrapRef}
        className="sticky top-0 z-10 scroll-mt-2 sm:static lg:col-start-1 lg:row-start-1"
      >
        <PlayerBox hostRef={yt.playerHostRef} />
      </div>

      {/* coverage bar + marking panel */}
      <div ref={controlsRef} className="max-sm:scroll-mt-[56.25vw] lg:col-start-1 lg:row-start-2">
        <CoverageBar
          clips={annotations}
          labels={moveLabels}
          playerRef={playerRef}
          playerReady={playerReady}
          activeIds={activeIds}
          onSelect={(id) => {
            const a = annotations.find((x) => x.id === id);
            if (a) (currentUserId ? loadAnnotation : loadClip)(a);
          }}
          onSeek={yt.jumpTo}
        />

        {current && (
          <section aria-label="Practice controls" className="mt-3 font-display text-sm">
            <div className="flex gap-2 items-center flex-wrap mb-2">
              <span className="text-ink-soft">{active >= 0 ? "Now playing" : "Selected"}</span>
              <Link className="font-bold text-denim hover:underline" href={"/moves/"+current.move.slug}>{current.move.name} ↗</Link>
              <a className="text-xs underline text-denim" target="_blank" rel="noopener noreferrer" href={youtubeWatchUrl(youtubeId,current.startSec)}>Watch on YouTube ↗</a>
              <span className="font-mono text-xs">{formatTimestamp(current.startSec)}{current.endSec!=null && "–"+formatTimestamp(current.endSec)}</span>
            </div>
            <div className="flex flex-wrap gap-1 items-center [&_button]:cursor-pointer [&_button]:rounded-md [&_button]:border [&_button]:border-line [&_button]:px-2 [&_button]:h-11 [&_button]:min-w-10 [&_button:disabled]:opacity-40 [&_button:hover]:border-denim">
              <button disabled={!playerReady || index===0} onClick={()=>navigateMove(-1)} aria-label="Previous move" title="Previous move (←)">←</button>
              <button disabled={!playerReady || index===annotations.length-1} onClick={()=>navigateMove(1)} aria-label="Next move" title="Next move (→)">→</button>
              {!currentUserId && <button disabled={!playerReady || (current.endSec ?? annotations[index+1]?.startSec ?? 0)<=current.startSec} onClick={togglePractice} aria-pressed={yt.loopRate!=null} title="Toggle loop (L)" className="aria-pressed:bg-amber-soft">{yt.loopRate ? "Stop loop":"Loop move"}</button>}
              {[0.25,0.5,1].map(r=><button key={r} className="aria-pressed:bg-ink aria-pressed:text-white" disabled={!playerReady} aria-pressed={(yt.loopRate ?? speed)===r} onClick={()=>changeSpeed(r)}>{r}×</button>)}
            </div>
            <p className="hidden sm:block mt-2 text-xs text-muted">← / → change move · L loop · [ / ] change speed</p>
          </section>
        )}
        <div className="mt-4 rounded-lg border border-line bg-panel">
          <button
            type="button"
            onClick={() => setPanelOpen((o) => !o)}
            aria-expanded={panelOpen}
            className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3"
          >
            <span className="font-display text-sm font-bold sm:text-lg">
              {currentUserId
                ? editingId != null
                  ? "Edit this move"
                  : "Mark a move"
                : "Adjust clip"}
            </span>
            <span className="font-display text-xs font-semibold text-muted">
              {panelOpen ? "▾ hide" : "▸ show"}
            </span>
          </button>
          {!panelOpen ? null : currentUserId ? (
          <form ref={formRef} action={formAction} className="space-y-3 px-4 pb-4">
            <p className="font-display text-xs text-muted">
              {editingId != null ? (
                <>Adjust the fields, then save — or cancel to go back to marking.</>
              ) : (
                <>
                  Play the video, hit <span className="font-mono">now</span> at the start of each
                  pattern, name it, add — repeat down the whole dance.
                </>
              )}
            </p>
            <FormError error={state.error} />
            <input type="hidden" name="danceId" value={danceId} />
            {editingId != null ? <input type="hidden" name="videoId" value={editingId} /> : null}

            <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
              <div>
                <label htmlFor="annotate-move" className="mb-0.5 block font-display text-xs font-semibold text-ink-soft">
                  Move
                </label>
                <MoveCombobox
                  id="annotate-move"
                  name="moveName"
                  required
                  placeholder="e.g. Whip"
                  inputRef={moveInputRef}
                  options={moveOptions}
                  value={moveName}
                  onChange={setMoveName}
                />
                {isUnknownMove ? (
                  <p className="mt-1.5 flex flex-wrap items-center gap-1.5 font-display text-xs text-muted">
                    <span>No move named “{trimmedMoveName}” yet.</span>
                    <a
                      href={`/moves/new?name=${encodeURIComponent(trimmedMoveName)}`}
                      target="_blank"
                      rel="noopener"
                      className="shrink-0 rounded-md border border-line bg-panel px-2 py-1 font-semibold hover:border-amber hover:text-amber"
                    >
                      + document it
                    </a>
                    <span>(opens a new tab, your marks stay put)</span>
                  </p>
                ) : null}
              </div>
              {startEndFields}
            </div>

            {/* clip playback: loop the marked segment, full speed or half speed */}
            {clipLoopControls}

            <div className="flex flex-wrap items-end gap-3">
              {moveVariants.length > 0 ? (
                <div className="w-full sm:w-52">
                  <label htmlFor="annotate-variant" className="mb-0.5 block font-display text-xs font-semibold text-ink-soft">
                    Variant <span className="font-normal text-muted">(optional)</span>
                  </label>
                  <select
                    id="annotate-variant"
                    name="variantId"
                    value={variantId}
                    onChange={(e) => setVariantId(e.target.value)}
                    className={inputClass("cursor-pointer min-w-0 max-w-full")}
                  >
                    <option value="">Not specified</option>
                    {moveVariants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              <div className="w-full sm:w-48">
                <label htmlFor="annotate-handhold" className="mb-0.5 block font-display text-xs font-semibold text-ink-soft">
                  Handhold <span className="font-normal text-muted">(optional)</span>
                </label>
                <select
                  id="annotate-handhold"
                  name="handholdId"
                  value={handholdId}
                  onChange={(e) => setHandholdId(e.target.value)}
                  className={inputClass("cursor-pointer min-w-0 max-w-full")}
                >
                  <option value="">Not specified</option>
                  {handholds.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-full sm:w-auto sm:flex-1">
                <label htmlFor="annotate-note" className="mb-0.5 block font-display text-xs font-semibold text-ink-soft">
                  Note <span className="font-normal text-muted">(optional)</span>
                </label>
                <Input
                  id="annotate-note"
                  name="note"
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. with a hand change exit"
                />
              </div>
              <PrimaryButton type="submit" disabled={pending}>
                {pending ? "Saving…" : editingId != null ? "Edit" : "Add move"}
              </PrimaryButton>
              {editingId != null ? (
                <button
                  type="button"
                  onClick={clearForm}
                  className="cursor-pointer pb-2.5 font-display text-sm text-muted hover:text-ink"
                >
                  Cancel
                </button>
              ) : null}
              {editingId != null &&
              (currentUserIsAdmin ||
                annotations.find((a) => a.id === editingId)?.addedBy === currentUserId) ? (
                <button
                  type="button"
                  onClick={removeEditingAnnotation}
                  disabled={removing}
                  className="ml-6 cursor-pointer rounded-md border border-danger/40 bg-panel px-3 py-2 font-display text-sm font-semibold text-danger hover:bg-danger/10 disabled:opacity-40"
                >
                  {removing ? "Removing…" : "Remove"}
                </button>
              ) : null}
            </div>
          </form>
          ) : (
            <div className="space-y-3 px-4 pb-4">
              <p className="font-display text-xs text-muted">
                Click a marked move, or set a start and end yourself, then loop it at full, half,
                or quarter speed.
              </p>
              <div className="flex flex-wrap gap-3">{startEndFields}</div>
              {clipLoopControls}
            </div>
          )}
        </div>

      </div>

      {/* annotation timeline */}
      <aside className="mt-6 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:mt-0">
        <h2 className="mb-3 font-display text-lg font-bold">
          Moves in this dance{" "}
          <span className="font-mono text-sm font-normal text-muted">({annotations.length})</span>
        </h2>
        {annotations.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line bg-panel/50 px-4 py-6 text-center font-display text-sm text-muted">
            Nothing marked yet — be the first to map this dance.
          </p>
        ) : (
          <ol className="relative ml-2 space-y-0 border-l-2 border-line max-h-[52dvh] lg:max-h-[70dvh] overflow-y-auto px-2">
            {annotations.map((a) => (
              <li
                key={a.id}
                className={`relative pb-4 pl-5 transition-colors ${
                  current?.id === a.id ? "rounded-r-md bg-amber-soft" : selectedId === a.id ? "rounded-r-md bg-denim/10" : ""
                }`}
              >
                <span
                  className={`absolute -left-[5px] top-2 h-2 w-2 rounded-full ${
                    editingId === a.id ? "bg-denim" : "bg-amber"
                  } ${current?.id === a.id ? "ring-4 ring-amber/30" : ""}`}
                  aria-hidden
                />
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <button
                    type="button"
                    onClick={() => (currentUserId ? loadAnnotation(a) : loadClip(a))}
                    className="cursor-pointer font-mono text-sm font-semibold text-denim hover:underline"
                    title={
                      currentUserId
                        ? "Load this clip into the form"
                        : "Load this clip into the loop controls"
                    }
                  >
                    {formatTimestamp(a.startSec)}
                    {a.endSec != null ? `–${formatTimestamp(a.endSec)}` : ""}
                  </button>
                  <Link
                    href={`/moves/${a.move.slug}`}
                    className="font-display text-sm font-semibold text-amber hover:underline"
                  >
                    {a.move.name}
                  </Link>
                  {a.handholdName ? (
                    <span className="rounded-full border border-line bg-panel px-2 py-0.5 font-display text-[11px] text-muted">
                      {a.handholdName}
                    </span>
                  ) : null}

                </div>
                {a.note ? <p className="font-display text-xs text-ink-soft">{a.note}</p> : null}
              </li>
            ))}
          </ol>
        )}
        {/* outside the panel so it shows even while the panel is folded away */}
        {currentUserId ? null : (
          <div className="mt-4">
            {needsVerification ? (
              <VerifyToMarkNotice />
            ) : (
              <JoinCallout title="Help map this dance" action="Join to mark moves" returnQuery="?mark=1">
                {annotations.length === 0
                  ? "No moves are marked yet. "
                  : `${annotations.length} move${annotations.length === 1 ? " is" : "s are"} marked so far. `}
                Play the video, and each time a pattern starts, tap{" "}
                <span className="font-mono">now</span> and name it.
              </JoinCallout>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
