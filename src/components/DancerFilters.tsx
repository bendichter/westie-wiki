"use client";

import Form from "next/form";
import { Input, Label, PrimaryButton, Select } from "./ui";

export function DancerFilters({ query, move, sort, moves }: {
  query: string;
  move: string;
  sort: string;
  moves: { name: string; slug: string }[];
}) {
  return (
    <Form
      action="/dancers"
      scroll={false}
      role="search"
      aria-label="Dancers"
      className="mb-5 grid grid-cols-1 min-[390px]:grid-cols-2 items-end gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_13rem]"
    >
      <div className="min-[390px]:col-span-2 min-w-0 md:col-span-1">
        <Label htmlFor="dancer-query">Dancer name</Label>
        <div className="flex gap-2">
          <Input id="dancer-query" type="search" name="q" defaultValue={query} maxLength={100}
            className="min-w-0 h-11" placeholder="Search dancers by name…" />
          <PrimaryButton type="submit">Search</PrimaryButton>
        </div>
      </div>
      <div className="min-w-0">
        <Label htmlFor="dancer-move">Has move</Label>
        <Select id="dancer-move" name="move" defaultValue={move} className="h-11 max-sm:px-1 max-sm:text-sm"
          onChange={event => event.currentTarget.form?.requestSubmit()}>
          <option value="">Any move</option>
          {moves.map(m => <option key={m.slug} value={m.slug}>{m.name}</option>)}
        </Select>
      </div>
      <div className="min-w-0">
        <Label htmlFor="dancer-sort">Sort by</Label>
        <Select id="dancer-sort" name="sort" defaultValue={sort} className="h-11 max-sm:px-1 max-sm:text-sm"
          onChange={event => event.currentTarget.form?.requestSubmit()}>
          <option value="first">First name (A–Z)</option>
          <option value="last">Last name (A–Z)</option>
          <option value="dances">Most dances</option>
          <option value="annotations">Most annotations</option>
        </Select>
      </div>
    </Form>
  );
}
