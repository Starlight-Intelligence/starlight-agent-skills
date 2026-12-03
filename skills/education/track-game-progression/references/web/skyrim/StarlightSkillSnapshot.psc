Scriptname StarlightSkillSnapshot extends Quest

; Attach to a quest in your own Skyrim SE PC Creation Kit plugin. Invoke
; SnapshotSkills() from an explicitly player-activated action.
; The script has no startup, polling or automatic event handlers.
Function SnapshotSkills()
    Actor playerActor = Game.GetPlayer()
    If !playerActor
        Return
    EndIf
    WriteSkill(playerActor, "Alchemy", "alchemy")
    WriteSkill(playerActor, "Alteration", "alteration")
    WriteSkill(playerActor, "Marksman", "archery")
    WriteSkill(playerActor, "Block", "block")
    WriteSkill(playerActor, "Conjuration", "conjuration")
    WriteSkill(playerActor, "Destruction", "destruction")
    WriteSkill(playerActor, "Enchanting", "enchanting")
    WriteSkill(playerActor, "HeavyArmor", "heavyarmor")
    WriteSkill(playerActor, "Illusion", "illusion")
    WriteSkill(playerActor, "LightArmor", "lightarmor")
    WriteSkill(playerActor, "Lockpicking", "lockpicking")
    WriteSkill(playerActor, "OneHanded", "onehanded")
    WriteSkill(playerActor, "Pickpocket", "pickpocket")
    WriteSkill(playerActor, "Restoration", "restoration")
    WriteSkill(playerActor, "Smithing", "smithing")
    WriteSkill(playerActor, "Sneak", "sneak")
    WriteSkill(playerActor, "Speechcraft", "speech")
    WriteSkill(playerActor, "TwoHanded", "twohanded")
EndFunction

Function WriteSkill(Actor playerActor, String actorValue, String markerId)
    Float baseValue = playerActor.GetBaseActorValue(actorValue)
    Int level = baseValue as Int
    If level >= 1 && level <= 100 && baseValue == level
        Debug.Trace("STARLIGHT_SKILL_V1|" + markerId + "|" + level)
    EndIf
EndFunction
