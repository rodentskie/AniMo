"use client"

import { Grid, Input, InputGroup, Stack, Text } from "@chakra-ui/react"
import { useState } from "react"
import { LuSearch } from "react-icons/lu"
import { TERMS } from "@/lib/terms"
import { TermCard } from "./TermCard"

export function TermsSearch() {
  const [query, setQuery] = useState("")
  const needle = query.trim().toLowerCase()
  const terms = needle
    ? TERMS.filter(
        (term) => term.term.toLowerCase().includes(needle) || term.definition.toLowerCase().includes(needle),
      )
    : TERMS

  return (
    <Stack gap="6">
      <InputGroup startElement={<LuSearch />} maxW="md">
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search terms…"
          aria-label="Search terms"
          rounded="full"
          bg="bg.panel"
        />
      </InputGroup>
      {terms.length === 0 ? (
        <Text color="fg.muted">No terms match &ldquo;{query.trim()}&rdquo;.</Text>
      ) : (
        <Grid templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))" }} gap="4">
          {terms.map((term) => (
            <TermCard key={term.term} term={term} />
          ))}
        </Grid>
      )}
    </Stack>
  )
}
