import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules starts with rules_version 2 and default-deny catch-all', () => {
  assert.ok(rules.includes("rules_version = '2';"));
  assert.ok(rules.includes('match /{document=**} {\n      allow read, write: if false;'));
});

test('firestore.rules enforces PII isolation and forbids blanket /users list', () => {
  assert.ok(rules.includes('allow list: if false;'));
  assert.ok(rules.includes('data.email == request.auth.token.email'));
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
});

test('firestore.rules enforces blueprint maxLength and enum bounds verbatim', () => {
  const userProps = blueprint.entities.UserProfile.properties;
  const analysisProps = blueprint.entities.VerificationAnalysis.properties;

  assert.ok(rules.includes(`data.displayName.size() <= ${userProps.displayName.maxLength}`));
  assert.ok(rules.includes(`data.email.size() <= ${userProps.email.maxLength}`));
  assert.ok(rules.includes(`data.contentLabel.size() <= ${analysisProps.contentLabel.maxLength}`));
  assert.ok(rules.includes(`data.summary.size() <= ${analysisProps.summary.maxLength}`));
  assert.ok(rules.includes("data.verdict in ['TRUE', 'MISLEADING', 'FALSE', 'INSUFFICIENT EVIDENCE']"));
});

test('firestore.rules enforces Dirty Dozen protections: ownership, immutability, timestamps, ID regex', () => {
  assert.ok(rules.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));
  assert.ok(rules.includes('existing().ownerId == request.auth.uid'));
  assert.ok(rules.includes('incoming().createdAt == request.time'));
  assert.ok(rules.includes('incoming().updatedAt == request.time'));
  assert.ok(rules.includes('exists(/databases/$(database)/documents/users/$(userId))'));
  assert.ok(rules.includes('allow update: if false;'));
});
