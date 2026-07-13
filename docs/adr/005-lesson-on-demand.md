# ADR 005: Generate lessons on demand

## Status

Accepted for future implementation

## Context

Generating a whole course after the interview wastes tokens, freezes early assumptions, and turns Learn2Future into a course generator rather than an adaptive mentor.

## Decision

Persist an editable roadmap, then generate only the next eligible lesson when the learner reaches it. Unlock the following topic only after required practice is validated successfully.

## Trade-offs

On-demand generation adds latency at lesson boundaries and requires durable progression state. It enables adaptation, limits cost, and prevents unused content. Background pre-generation of an entire course is prohibited; narrowly bounded caching may be evaluated later.

## Consequences

Roadmap nodes and lesson instances will be separate concepts. Validation results become progression inputs. None of these models are implemented in the foundation milestone.
