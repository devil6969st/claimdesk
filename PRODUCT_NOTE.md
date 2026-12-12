# Product note: ClaimDesk

**Name:** Shankaraditya Kompella

## 1. Who I'm building for

**Neha, the car owner, on a bad day.** Her car has been stolen or hit, she is
standing outside with her phone in one hand, and she does not know what happens
next. She does not know which papers she is supposed to have. She does not know
what she will be paid. She does not want to fill in a long form in a car park.
She wants two things: to be told what happens next, and to not be asked for the
same thing twice.

**The claims person working through claim number 200 of the day.** They are not
reading a story; they are scanning a list for the person who is waiting on them
right now. They need to see at a glance whether the system has already made a
call on this claim, what papers are still missing, and what they are allowed to
do next — so that whatever they do still makes sense to their manager a month
later.

## 2. My bet

**For the claim type that scares people most, the form should mostly
disappear.** When someone says their car was stolen, ClaimDesk skips the
questions that make no sense (which garage will repair it, what the repair will
cost) and takes them straight to one screen. That screen shows what the payment
is based on, the four papers a theft claim actually needs, and one plain
sentence: the money is released only after we check the police report, both
keys and the car.

A normal claim form treats a theft like an accident with a different dropdown.
But a stolen car isn't being repaired, the amount isn't a guess, and the honest
answer to "how much will I get" is "we'll confirm after we check". Putting all
of that on one screen instead of four is the difference: pick Theft in the
customer app, press Continue, and you are there.

## 3. My two screens

**Customer — reporting a theft**

```
┌─────────────────────────────────────────────┐
│  ClaimDesk            Neha ▾   Your car ▾   │
├─────────────────────────────────────────────┤
│  ①──②────────────────────③                │
│ Your car   What happened        Your payout │
│                                             │
│  Your payout                                │
│  Based on the car's value minus ₹1,000      │
│                              ₹8,49,000      │
│  Paid only after our team checks the theft  │
│                                             │
│  Papers you have                            │
│   ☑ Registration paper   ☑ Driving licence  │
│   ☑ Police report (FIR)  ☑ Both car keys    │
│                                             │
│  Before you send                           │
│   ☑ A licensed driver was driving           │
│   ☑ No alcohol or drugs were involved       │
│   ☑ The car was not being used for hire     │
│                        [ Send this claim ]  │
└─────────────────────────────────────────────┘
```

The most important thing on this screen is the line under the amount: this
number is an estimate, and payment only comes after the checks.

**Claims team — one claim**

```
┌──────────────────────────────────────────────────────┐
│ CL-0117  With a senior reviewer  Theft  ₹8,49,000    │
│ Neha's Hyundai Venue · KA-03-NB-8801 · policy MP-1013│
├────────────────────────────┬─────────────────────────┤
│ Why it went here           │ The car and policy      │
│ Theft claims always get a  │ Papers we have          │
│ senior reviewer            │ Statements we checked   │
│                            │  Licence     [Checked ▾]│
│ What we checked            │  Alcohol     [Pending ▾]│
│  Licence     ● Checked     │  For hire    [Problem ▾]│
│  Alcohol     ● Pending     │  note: taxi sticker…    │
│  For hire    ● Problem     │                         │
│                            │ What happened so far    │
│ [Move this claim on…]      │  Reported · checked     │
└────────────────────────────┴─────────────────────────┘
```

The most important thing is the top-left box: the claims person should never
have to guess what the system already did, or do it again by hand.

## 4. My assumptions

1. **Asking for a first name is a shortcut for the demo, not real security.**
   The brief gives no passwords, so the customer app asks for a first name and
   treats the same name as the same person. It is labelled as a demo in the app.
   Nobody should treat it as a login.

2. **Even a stolen car is recorded against a garage.** The system's records
   expect every claim to name a garage, so a theft claim quietly uses one in the
   customer's city while showing no garage at all. No repair happens there.

3. **The three "before you send" statements are the customer's word, checked
   by a person afterwards.** The automatic decision has to be made the moment
   the claim arrives, so it uses what the customer said. A claims person then
   marks each statement as checked, or as a problem, and the customer sees that
   on their tracking page.
