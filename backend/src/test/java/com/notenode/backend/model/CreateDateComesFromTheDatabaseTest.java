package com.notenode.backend.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;
import org.junit.jupiter.api.Test;

import com.notenode.backend.repository.NoteNodeRepository;
import com.notenode.backend.repository.NoteRepository;

import jakarta.persistence.Column;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

/*
 * WHY THIS FILE EXISTS (2026-11-01, docs/P5-PLAN.md section 2 item 28's open half, your word "(b)" asked in
 * docs/P5-ITEM26-STOP-20261031-1952.md's "WHAT REMAINS" item 3).
 *
 * The ruling is short: a creation date is the DATABASE's to supply, not the caller's. Both entities now map the column
 * `insertable = false`, so the INSERT Hibernate builds leaves the column out and the column's own
 * `DEFAULT CURRENT_TIMESTAMP` answers it, and `@Generated(event = INSERT)` reads the stored value back so the answer a
 * create gives names what the row really holds. The change is three words of mapping on two fields - and a mapping is
 * exactly the kind of thing this suite CAN read and CAN refuse a drift in.
 *
 * WHAT THIS CAN PROVE: that the two mappings send no creation date on insert and no creation date on update; that the
 * stored value is read back after the insert and is never written by Java; that the mapping no longer claims a null
 * rule and a default that the live schema contradicts (measured 2026-11-01 in
 * `C:/msys64/tmp/p5_r208_askcreation_readonly.sql`: `is_nullable` YES and `column_default`
 * `CURRENT_TIMESTAMP` on both tables); that the request shape is untouched - the DTOs still bind a body `createDate`;
 * and that no guarded statement of either repository names the column in a write.
 *
 * WHAT THIS CANNOT PROVE, named rather than implied, in the same words `TitleUniquenessRuleTest` and
 * `GuardedWriteClearingTest` use for their own limits: there is no database in this suite (every repository in
 * `src/test` is a mock, and `repository/NoteRepository`'s own header says a declared query is parsed when the
 * application BOOTS), so this file cannot show that an INSERT without the column really lands a timestamp, that the
 * read-back fills the field, or what any address answers on the wire. Those are owed to the boot under `ddl-auto:
 * validate` and to a live create read back out of the row - and this stop restarted nothing, so 8085 still carries the
 * OLD mapping until your restart word is given. It also cannot show what the trigger chain stores in a HISTORY row's
 * own `create_date`: that column has its own default in `setup/sql/createSchema.SQL` and this piece touched nothing of
 * it.
 */
class CreateDateComesFromTheDatabaseTest {

    private static Field createDateField(Class<?> entity) {
        try {
            return entity.getDeclaredField("createDate");
        } catch (NoSuchFieldException e) {
            throw new AssertionError(entity.getSimpleName()
                    + " no longer has a createDate field - the creation date has stopped being mapped at all, and a read"
                    + " of a row would stop carrying it", e);
        }
    }

    private static Column columnOf(Class<?> entity) {
        Column column = createDateField(entity).getAnnotation(Column.class);
        assertNotNull(column, entity.getSimpleName() + ".createDate carries no @Column - it is not a mapped column");
        return column;
    }

    private static Generated generatedOf(Class<?> entity) {
        Generated generated = createDateField(entity).getAnnotation(Generated.class);
        assertNotNull(generated, entity.getSimpleName()
                + ".createDate carries no @Generated - the stored date would not be read back, and a create answer"
                + " would name the value the caller sent instead of the one the database recorded");
        return generated;
    }

    @Test
    void theNoteMappingSendsNoCreationDateOnInsertOrUpdate() {
        Column column = columnOf(Note.class);
        assertEquals("create_date", column.name(),
                "the field is expected to stay the mapping of the note table's create_date column");
        assertFalse(column.insertable(),
                "your word (b): the INSERT must leave create_date out so the column's DEFAULT CURRENT_TIMESTAMP answers"
                        + " it - an insertable mapping sends the null the entity holds and overruns that default");
        assertFalse(column.updatable(),
                "no write of this application has ever moved a creation date, and this ruling does not start");
    }

    @Test
    void theFolderMappingSendsNoCreationDateOnInsertOrUpdate() {
        Column column = columnOf(NoteNode.class);
        assertEquals("create_date", column.name(),
                "the folder twin is expected to stay the mapping of the notenode table's create_date column");
        assertFalse(column.insertable(), "the folder create is the same ruling, measured the same way in 2026-10-27");
        assertFalse(column.updatable(), "rename, mark inactive, mark active and move all leave this column alone");
    }

    @Test
    void bothEntitiesReadTheStoredDateBackAfterTheInsertAndNeverWriteOne() {
        for (Class<?> entity : new Class<?>[]{Note.class, NoteNode.class}) {
            Generated generated = generatedOf(entity);
            assertEquals(1, generated.event().length,
                    entity.getSimpleName() + ": the date is generated by the INSERT alone - an UPDATE event would ask the"
                            + " database for the value on every write of a row that carries none");
            assertTrue(List.of(generated.event()).contains(EventType.INSERT),
                    entity.getSimpleName() + ": without an INSERT event the value Hibernate answers with is the value the"
                            + " body sent, which is the thing your ruling of item 10 says the backend must not trust");
            assertFalse(generated.writable(),
                    entity.getSimpleName() + ": writable would put Java's value back into the statement");
            assertEquals("", generated.sql(),
                    entity.getSimpleName() + ": the column's own DEFAULT answers it; a hand-written expression here"
                            + " would be a second clock to keep honest");
            assertEquals(LocalDateTime.class, createDateField(entity).getType(),
                    entity.getSimpleName() + ": the read side of the column keeps its shape");
        }
    }

    @Test
    void theMappingNoLongerClaimsWhatTheLiveSchemaContradicts() {
        for (Class<?> entity : new Class<?>[]{Note.class, NoteNode.class}) {
            Column column = columnOf(entity);
            assertEquals("", column.columnDefinition(),
                    entity.getSimpleName() + ": the mapping used to repeat the column's DEFAULT in Java, where"
                            + " ddl-auto: validate never read it and the database never asked for it");
            assertTrue(column.nullable(),
                    entity.getSimpleName() + ": the live column answers is_nullable YES (measured 2026-11-01) and one"
                            + " stored note row reads NULL - the mapping must not claim the opposite of the schema");
        }
    }

    @Test
    void theRequestBodyShapeIsUntouched() {
        for (Class<?> dto : new Class<?>[]{com.notenode.backend.dto.NoteWriteRequest.class,
                com.notenode.backend.dto.NodeWriteRequest.class}) {
            try {
                dto.getMethod("getCreateDate");
                dto.getMethod("setCreateDate", LocalDateTime.class);
            } catch (NoSuchMethodException e) {
                throw new AssertionError(dto.getSimpleName()
                        + " stopped binding a createDate: the ruling is that the value is not WRITTEN, not that the"
                        + " wire shape changes - the two controller tests that pin the binding would drift with it", e);
            }
        }
    }

    @Test
    void noGuardedStatementOfEitherRepositoryNamesTheCreationDate() {
        List<String> offenders = new ArrayList<>();
        for (Class<?> repository : new Class<?>[]{NoteRepository.class, NoteNodeRepository.class}) {
            for (Method method : repository.getDeclaredMethods()) {
                if (method.getAnnotation(Modifying.class) == null) {
                    continue;
                }
                Query query = method.getAnnotation(Query.class);
                if (query == null || query.value() == null) {
                    continue;
                }
                String statement = query.value();
                if (statement.toLowerCase().contains("set") && statement.toLowerCase().contains("create_date")) {
                    offenders.add(repository.getSimpleName() + "#" + method.getName());
                }
            }
        }
        assertEquals(List.of(), offenders,
                "a guarded UPDATE that wrote create_date would put a caller's date back into a row this ruling says the"
                        + " database stamps once");
    }
}
