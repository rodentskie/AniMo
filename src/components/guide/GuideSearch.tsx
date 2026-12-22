"use client"

import { Button, Card, EmptyState, Grid, Heading, Input, InputGroup, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"
import { useState, type ReactNode } from "react"
import { LuArrowRight, LuSearch, LuSearchX } from "react-icons/lu"
import { FaqAccordion } from "@/components/guide/FaqAccordion"
import { GuideCard } from "@/components/guide/GuideCard"
import { TermCard } from "@/components/terms/TermCard"
import { toPlainText } from "@/lib/content"
import { GUIDE_PAGE } from "@/lib/guide-content"
import { TERMS } from "@/lib/terms"
import type { FaqData, GuideCardData } from "@/types/guide"

interface GuideSearchProps {
  cards: GuideCardData[]
  faqs: FaqData[]
}

const includes = (needle: string, ...texts: string[]) => texts.some((text) => text.toLowerCase().includes(needle))

function GuideSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Stack as="section" gap="4" aria-labelledby={id}>
      <Heading as="h2" id={id} size="xl" color="fg.heading">
        {title}
      </Heading>
      {children}
    </Stack>
  )
}

function NoResults({ query }: { query: string }) {
  return (
    <EmptyState.Root borderWidth="1px" borderColor="border.subtle" rounded="xl" bg="bg.surface">
      <EmptyState.Content>
        <EmptyState.Indicator>
          <LuSearchX />
        </EmptyState.Indicator>
        <EmptyState.Title>
          {GUIDE_PAGE.noResults} for &ldquo;{query}&rdquo;
        </EmptyState.Title>
        <EmptyState.Description>{GUIDE_PAGE.noResultsHint}</EmptyState.Description>
      </EmptyState.Content>
    </EmptyState.Root>
  )
}

export function GuideSearch({ cards, faqs }: GuideSearchProps) {
  const [query, setQuery] = useState("")
  const needle = query.trim().toLowerCase()

  const matchedCards = needle ? cards.filter((card) => includes(needle, card.title, toPlainText(card.text))) : cards
  const matchedFaqs = needle ? faqs.filter((faq) => includes(needle, faq.question, toPlainText(faq.answer))) : faqs
  const matchedTerms = needle ? TERMS.filter((term) => includes(needle, term.term, term.definition)) : []
  const nothingFound = needle !== "" && matchedCards.length + matchedFaqs.length + matchedTerms.length === 0

  return (
    <Stack gap="10">
      <InputGroup startElement={<LuSearch />}>
        <Input
          type="search"
          size="lg"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={GUIDE_PAGE.searchPlaceholder}
          aria-label={GUIDE_PAGE.searchLabel}
          rounded="full"
          bg="bg.panel"
        />
      </InputGroup>

      {nothingFound ? (
        <NoResults query={query.trim()} />
      ) : (
        <>
          {matchedCards.length > 0 && (
            <GuideSection id="guide-steps" title={GUIDE_PAGE.stepsTitle}>
              <Grid templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))" }} gap="4">
                {matchedCards.map((card) => (
                  <GuideCard key={card.number} card={card} />
                ))}
              </Grid>
            </GuideSection>
          )}

          {matchedFaqs.length > 0 && (
            <GuideSection id="guide-faq" title={GUIDE_PAGE.faqTitle}>
              <FaqAccordion faqs={matchedFaqs} />
            </GuideSection>
          )}

          <GuideSection id="guide-terms" title={GUIDE_PAGE.termsTitle}>
            {matchedTerms.length > 0 && (
              <Grid templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))" }} gap="4">
                {matchedTerms.map((term) => (
                  <TermCard key={term.term} term={term} headingAs="h3" />
                ))}
              </Grid>
            )}
            <Card.Root variant="outline" bg="brand.subtle" borderColor="brand.muted">
              <Card.Body gap="4" flexDirection={{ base: "column", md: "row" }} alignItems={{ md: "center" }} justifyContent="space-between">
                <Text color="fg.muted">{GUIDE_PAGE.termsDescription}</Text>
                <Button asChild variant="outline" flexShrink="0">
                  <NextLink href="/terms">
                    {GUIDE_PAGE.termsLink} <LuArrowRight />
                  </NextLink>
                </Button>
              </Card.Body>
            </Card.Root>
          </GuideSection>
        </>
      )}
    </Stack>
  )
}
