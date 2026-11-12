--
-- PostgreSQL database dump
--

-- Dumped from database version 16.6
-- Dumped by pg_dump version 16.6

-- Started on 2025-02-22 17:48:24
-- ---------------------------------------------------------------------------
-- HAND-EDITED AFTER THE DUMP (this block is not pg_dump output).
-- The six history trigger function bodies below - after insert, after update and after delete, on the note table
-- (note) and on the folder table (notenode) - were replaced by hand on 2026-10-25, on the owner's word, so that a
-- fresh database built by setup/sql/script.bat starts with the fixed history chain instead of the old one.
--
-- WHAT THE OLD BODIES DID. The four bodies that follow a change to a row that already exists ran one follow-up
-- update that named its target rows by condition only: same item, not the row just written, still unchained - no
-- order and no limit. When an item had two or more unchained history rows at that moment, every one of them was
-- pointed at the new row and the chain became a fan. The two after insert bodies wrote a row with no link and
-- attached it to nothing, which is right for the first history row of an item and wrong when the item already
-- has history.
--
-- WHAT THE NEW BODIES DO. Each of the six now attaches the new history row to exactly one row: the unchained
-- history row of the same item with the newest date, ties broken by the larger row identifier. A history row's
-- date is the start time of the transaction that wrote it, so one transaction that writes two history rows for
-- the same item gives both rows the same date, and the tie break then decides. That identifier is random, so the
-- second key decides nothing meaningful - it only makes the same run over the same rows always pick the same row.
-- For the first history row of an item the pick finds nothing and touches nothing, which is what a first row is
-- supposed to look like.
--
-- WHAT THE SAME SIX BODIES GAINED A SECOND TIME, ON 2026-10-27. One entry per body, no more: the subject row's
-- OWN `active` flag - `NEW.active` in the four bodies that follow an insert or an update, `OLD.active` in the two
-- that follow a delete, because a delete copy describes the row as it was when it went. Before this, `active` in
-- the two history tables was a column with `DEFAULT true` that no trigger ever wrote, so every history row read
-- `active = true` - including every row written for a row that is marked Deleted today, and the folder history
-- panel prints that column. This was applied to the live database on the owner's word on 2026-10-27 with
-- setup/sql/p5_15_historyCarriesItsRowsOwnActive.SQL, and it is carried into this file in the same pass, so a
-- fresh database does not start with the defect the live one has just been cleared of. No stored history row was
-- rewritten by that apply: the rows written before it keep the value the column default gave them.
--
-- WHERE THE SAME BODIES LIVE. These six bodies are byte-for-byte the bodies in
-- setup/sql/p5_15_historyCarriesItsRowsOwnActive.SQL, the file this live database was fixed with on 2026-10-27 -
-- and those six are the six of setup/sql/p5_13_historyChainOneTarget.SQL (the 2026-10-25 fix, still in force)
-- plus the `active` entry and nothing else: each body is 20 bytes longer than its p5_13 twin, 8 in the column
-- list and 12 in the VALUES line. The triggers themselves are untouched here: same names, firing at the same
-- moments, only the function bodies they call changed. Everything else in this file is still plain pg_dump output.
-- ---------------------------------------------------------------------------

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 3 (class 3079 OID 19387)
-- Name: unaccent; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;


--
-- TOC entry 4919 (class 0 OID 0)
-- Dependencies: 3
-- Name: EXTENSION unaccent; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION unaccent IS 'text search dictionary that removes accents';


--
-- TOC entry 2 (class 3079 OID 17617)
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- TOC entry 4920 (class 0 OID 0)
-- Dependencies: 2
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- TOC entry 233 (class 1255 OID 17675)
-- Name: insert_note_history_on_delete(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.insert_note_history_on_delete() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO note_history (note_id, title, content, parent_notenode_id, active, operation, version_id)
    VALUES (OLD.id, OLD.title, OLD.content, OLD.parent_notenode_id, OLD.active, 'DELETE', NULL)
    RETURNING id INTO new_history_id;

    UPDATE note_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM note_history candidate
                  WHERE candidate.note_id = OLD.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$$;


ALTER FUNCTION public.insert_note_history_on_delete() OWNER TO postgres;

--
-- TOC entry 231 (class 1255 OID 17671)
-- Name: insert_note_history_on_insert(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.insert_note_history_on_insert() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO note_history (note_id, title, content, parent_notenode_id, active, operation, version_id)
    VALUES (NEW.id, NEW.title, NEW.content, NEW.parent_notenode_id, NEW.active, 'INSERT', NULL)
    RETURNING id INTO new_history_id;

    UPDATE note_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM note_history candidate
                  WHERE candidate.note_id = NEW.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$$;


ALTER FUNCTION public.insert_note_history_on_insert() OWNER TO postgres;

--
-- TOC entry 232 (class 1255 OID 17673)
-- Name: insert_note_history_on_update(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.insert_note_history_on_update() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO note_history (note_id, title, content, parent_notenode_id, active, operation, version_id)
    VALUES (NEW.id, NEW.title, NEW.content, NEW.parent_notenode_id, NEW.active, 'UPDATE', NULL)
    RETURNING id INTO new_history_id;

    -- One row only: the unchained row with the newest date. Ties are broken by the row identifier, and that second
    -- key is arbitrary - see the header of this file.
    UPDATE note_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM note_history candidate
                  WHERE candidate.note_id = NEW.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$$;


ALTER FUNCTION public.insert_note_history_on_update() OWNER TO postgres;

--
-- TOC entry 236 (class 1255 OID 17699)
-- Name: insert_notenode_history_on_delete(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.insert_notenode_history_on_delete() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO notenode_history (notenode_id, name, parent_id, active, operation, version_id)
    VALUES (OLD.id, OLD.name, OLD.parent_id, OLD.active, 'DELETE', NULL)
    RETURNING id INTO new_history_id;

    UPDATE notenode_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM notenode_history candidate
                  WHERE candidate.notenode_id = OLD.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$$;


ALTER FUNCTION public.insert_notenode_history_on_delete() OWNER TO postgres;

--
-- TOC entry 234 (class 1255 OID 17695)
-- Name: insert_notenode_history_on_insert(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.insert_notenode_history_on_insert() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO notenode_history (notenode_id, name, parent_id, active, operation, version_id)
    VALUES (NEW.id, NEW.name, NEW.parent_id, NEW.active, 'INSERT', NULL)
    RETURNING id INTO new_history_id;

    UPDATE notenode_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM notenode_history candidate
                  WHERE candidate.notenode_id = NEW.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$$;


ALTER FUNCTION public.insert_notenode_history_on_insert() OWNER TO postgres;

--
-- TOC entry 235 (class 1255 OID 17697)
-- Name: insert_notenode_history_on_update(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.insert_notenode_history_on_update() RETURNS trigger
    LANGUAGE plpgsql
    AS $$

DECLARE
      new_history_id UUID;
BEGIN

    INSERT INTO notenode_history (notenode_id, name, parent_id, active, operation, version_id)
    VALUES (NEW.id, NEW.name, NEW.parent_id, NEW.active, 'UPDATE', NULL)
    RETURNING id INTO new_history_id;

    UPDATE notenode_history
       SET version_id = new_history_id
     WHERE id = (SELECT candidate.id
                   FROM notenode_history candidate
                  WHERE candidate.notenode_id = NEW.id
                    AND candidate.id <> new_history_id
                    AND candidate.version_id IS NULL
                  ORDER BY candidate.create_date DESC, candidate.id DESC
                  LIMIT 1);

    RETURN NEW;
END;
$$;


ALTER FUNCTION public.insert_notenode_history_on_update() OWNER TO postgres;

--
-- TOC entry 241 (class 1255 OID 19384)
-- Name: update_search_vector(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_search_vector() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.search_vector := to_tsvector(NEW.lang, NEW.title || ' ' || NEW.content);
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.update_search_vector() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 218 (class 1259 OID 17641)
-- Name: note; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.note (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    title character varying(255) NOT NULL,
    content text NOT NULL,
    parent_notenode_id uuid,
    create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    active boolean DEFAULT true,
    search_vector tsvector,
    lang regconfig DEFAULT 'english'::regconfig
);


ALTER TABLE public.note OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 17656)
-- Name: note_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.note_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    note_id uuid NOT NULL,
    title character varying(255) NOT NULL,
    content text NOT NULL,
    parent_notenode_id uuid,
    create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    active boolean DEFAULT true,
    operation character varying(10) NOT NULL,
    version_id uuid
);


ALTER TABLE public.note_history OWNER TO postgres;

--
-- TOC entry 217 (class 1259 OID 17628)
-- Name: notenode; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notenode (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    name character varying(255) NOT NULL,
    parent_id uuid,
    create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    active boolean DEFAULT true
);


ALTER TABLE public.notenode OWNER TO postgres;

--
-- TOC entry 220 (class 1259 OID 17677)
-- Name: notenode_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notenode_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    notenode_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    parent_id uuid,
    create_date timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    active boolean DEFAULT true,
    operation character varying(10) NOT NULL,
    version_id uuid
);


ALTER TABLE public.notenode_history OWNER TO postgres;

--
-- TOC entry 4751 (class 2606 OID 17665)
-- Name: note_history note_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.note_history
    ADD CONSTRAINT note_history_pkey PRIMARY KEY (id);


--
-- TOC entry 4744 (class 2606 OID 17650)
-- Name: note note_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.note
    ADD CONSTRAINT note_pkey PRIMARY KEY (id);


--
-- TOC entry 4757 (class 2606 OID 17684)
-- Name: notenode_history notenode_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notenode_history
    ADD CONSTRAINT notenode_history_pkey PRIMARY KEY (id);


--
-- TOC entry 4741 (class 2606 OID 17635)
-- Name: notenode notenode_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notenode
    ADD CONSTRAINT notenode_pkey PRIMARY KEY (id);


--
-- TOC entry 4746 (class 1259 OID 17704)
-- Name: idx_note_history_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_note_history_active ON public.note_history USING btree (active);


--
-- TOC entry 4747 (class 1259 OID 17705)
-- Name: idx_note_history_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_note_history_created_at ON public.note_history USING btree (create_date);


--
-- TOC entry 4748 (class 1259 OID 17703)
-- Name: idx_note_history_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_note_history_id ON public.note_history USING btree (id);


--
-- TOC entry 4749 (class 1259 OID 17706)
-- Name: idx_note_history_id_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_note_history_id_active ON public.note_history USING btree (id, active);


--
-- TOC entry 4742 (class 1259 OID 17702)
-- Name: idx_note_parent_notenode_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_note_parent_notenode_id ON public.note USING btree (parent_notenode_id);


--
-- TOC entry 4752 (class 1259 OID 17708)
-- Name: idx_notenode_history_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notenode_history_active ON public.notenode_history USING btree (active);


--
-- TOC entry 4753 (class 1259 OID 17709)
-- Name: idx_notenode_history_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notenode_history_created_at ON public.notenode_history USING btree (create_date);


--
-- TOC entry 4754 (class 1259 OID 17707)
-- Name: idx_notenode_history_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notenode_history_id ON public.notenode_history USING btree (id);


--
-- TOC entry 4755 (class 1259 OID 17710)
-- Name: idx_notenode_history_id_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notenode_history_id_active ON public.notenode_history USING btree (id, active);


--
-- TOC entry 4739 (class 1259 OID 17701)
-- Name: idx_notenode_parent_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notenode_parent_id ON public.notenode USING btree (parent_id);


--
-- TOC entry 4745 (class 1259 OID 19386)
-- Name: search_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX search_idx ON public.note USING gin (search_vector);


--
-- TOC entry 4766 (class 2620 OID 17676)
-- Name: note after_note_delete; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER after_note_delete AFTER DELETE ON public.note FOR EACH ROW EXECUTE FUNCTION public.insert_note_history_on_delete();


--
-- TOC entry 4767 (class 2620 OID 17672)
-- Name: note after_note_insert; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER after_note_insert AFTER INSERT ON public.note FOR EACH ROW EXECUTE FUNCTION public.insert_note_history_on_insert();


--
-- TOC entry 4768 (class 2620 OID 17674)
-- Name: note after_note_update; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER after_note_update AFTER UPDATE ON public.note FOR EACH ROW EXECUTE FUNCTION public.insert_note_history_on_update();


--
-- TOC entry 4763 (class 2620 OID 17700)
-- Name: notenode after_notenode_delete; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER after_notenode_delete AFTER DELETE ON public.notenode FOR EACH ROW EXECUTE FUNCTION public.insert_notenode_history_on_delete();


--
-- TOC entry 4764 (class 2620 OID 17696)
-- Name: notenode after_notenode_insert; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER after_notenode_insert AFTER INSERT ON public.notenode FOR EACH ROW EXECUTE FUNCTION public.insert_notenode_history_on_insert();


--
-- TOC entry 4765 (class 2620 OID 17698)
-- Name: notenode after_notenode_update; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER after_notenode_update AFTER UPDATE ON public.notenode FOR EACH ROW EXECUTE FUNCTION public.insert_notenode_history_on_update();


--
-- TOC entry 4769 (class 2620 OID 19385)
-- Name: note notes_search_update; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER notes_search_update BEFORE INSERT OR UPDATE ON public.note FOR EACH ROW EXECUTE FUNCTION public.update_search_vector();


--
-- TOC entry 4760 (class 2606 OID 17666)
-- Name: note_history fk_version; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.note_history
    ADD CONSTRAINT fk_version FOREIGN KEY (version_id) REFERENCES public.note_history(id);


--
-- TOC entry 4761 (class 2606 OID 17690)
-- Name: notenode_history fk_version; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notenode_history
    ADD CONSTRAINT fk_version FOREIGN KEY (version_id) REFERENCES public.notenode_history(id);


--
-- TOC entry 4759 (class 2606 OID 17651)
-- Name: note note_parent_notenode_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.note
    ADD CONSTRAINT note_parent_notenode_id_fkey FOREIGN KEY (parent_notenode_id) REFERENCES public.notenode(id) ON DELETE CASCADE;


--
-- TOC entry 4762 (class 2606 OID 17685)
-- Name: notenode_history notenode_history_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notenode_history
    ADD CONSTRAINT notenode_history_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.notenode(id);


--
-- TOC entry 4758 (class 2606 OID 17636)
-- Name: notenode notenode_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notenode
    ADD CONSTRAINT notenode_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.notenode(id) ON DELETE CASCADE;


-- ---------------------------------------------------------------------------
-- 2026-11-12, WHY THE DUMP'S SEVEN `notenode` GRANT LINES ARE NOT HERE ANY MORE (RULED BY THE OWNER'S WORD
-- "Nah you fix those now"; THE HAND THAT MADE THIS CHANGE RAN 0 STATEMENT OF ANY KIND AND 0 `psql` ).
--
-- THIS FILE ENDED WITH SEVEN STATEMENTS COPIED OUT OF THE LIVE DUMP, AND ALL SEVEN NAME THE ROLE `notenode`
-- AS THEIR GRANTEE: `GRANT USAGE ON SCHEMA public TO notenode`, FOUR `GRANT SELECT,INSERT,DELETE,UPDATE ON
-- TABLE public.<name> TO notenode` (note / note_history / notenode / notenode_history), AND TWO
-- `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public ... TO notenode` (SEQUENCES, TABLES).
--
-- `setup/sql/script.bat` ran THIS FILE at its line 18 and `user.SQL` at its line 19, and THE ROLE `notenode`
-- IS CREATED INSIDE `user.SQL` -- by `CREATE USER notenode WITH PASSWORD :'notenode_password'`. So on a
-- database built from zero, every one of those seven lines met a role that did not exist yet and answered
-- `ERROR: role "notenode" does not exist`. `script.bat` carries 0 `ON_ERROR_STOP`, so psql printed the
-- errors, kept going and still exited 0 -- a clean build with red lines in it.
--
-- NOTHING IS LOST BY THEIR REMOVAL, AND THAT WAS CHECKED LINE BY LINE BEFORE ANYTHING WAS REMOVED: the
-- equivalent grants already run in `user.SQL`, ONE COMMAND LATER AND THEREFORE WHERE THE ROLE EXISTS --
-- `user.SQL:12` grants USAGE on the schema, `user.SQL:15` grants SELECT, INSERT, UPDATE, DELETE on ALL TABLES
-- in the schema, `user.SQL:18` grants USAGE, SELECT on ALL SEQUENCES, and `user.SQL:21` and `user.SQL:22` set
-- the same default privileges for future tables and sequences (both files are run by the same `-U postgres`
-- connection, which is what `ALTER DEFAULT PRIVILEGES` without a `FOR ROLE` clause applies to). This file
-- creates the tables and the constraints; `user.SQL` hands them to the application role. That order is what
-- the files were always meant to have.
--
-- The seven removed lines are named above in full so a later hand can put them back with its eyes open. 0
-- privilege of `notenode_app` is touched by this change -- that role is built by `appRole.SQL`, elsewhere.
-- ---------------------------------------------------------------------------


-- Completed on 2025-02-22 17:48:24

--
-- PostgreSQL database dump complete
--

