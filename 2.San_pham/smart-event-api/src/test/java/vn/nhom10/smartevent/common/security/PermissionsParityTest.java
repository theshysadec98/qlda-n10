package vn.nhom10.smartevent.common.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

/**
 * Keeps the Java matrix identical to the frontend's {@code src/lib/permissions.ts}.
 *
 * <p>The parser understands the file's current shape: a {@code MODULE_KEYS} string array, inline grant
 * objects ({@code role: { module: 'action', ... }}) and constants built by {@code MODULE_KEYS.reduce} with a
 * single {@code if (key !== 'x') grants[key] = 'action'} rule. Anything else fails the test loudly so the
 * parser gets updated instead of silently passing.
 */
class PermissionsParityTest {

    private static final Path FE_PERMISSIONS = Path.of("..", "smart-event-web", "src", "lib", "permissions.ts");

    private static final Pattern MODULE_KEYS_BLOCK =
            Pattern.compile("export const MODULE_KEYS = \\[(.*?)\\] as const", Pattern.DOTALL);
    private static final Pattern QUOTED = Pattern.compile("'([a-z_]+)'");
    private static final Pattern PERMISSIONS_BLOCK =
            Pattern.compile("export const PERMISSIONS: Record<Role, Grants> = \\{(.*?)\\n}", Pattern.DOTALL);
    private static final Pattern INLINE_ROLE = Pattern.compile("^([a-z]+): \\{(.*)},?$");
    private static final Pattern CONSTANT_ROLE = Pattern.compile("^([a-z]+): ([A-Z_]+),?$");
    private static final Pattern GRANT = Pattern.compile("^([a-z]+): '(view|manage)'$");
    private static final String REDUCE_TEMPLATE =
            "const %s = MODULE_KEYS\\.reduce<Grants>\\(\\(grants, key\\) => \\{\\s*"
                    + "if \\(key !== '([a-z]+)'\\) grants\\[key] = '(view|manage)'\\s*return grants\\s*}, \\{}\\)";

    @Test
    void javaMatrix_matchesFrontendPermissionsTs_cellByCell() throws IOException {
        // Given / Arrange
        final String source = Files.readString(frontendFile(), StandardCharsets.UTF_8);
        final List<String> moduleKeys = parseModuleKeys(source);
        final Map<String, Map<String, String>> frontend = parsePermissions(source, moduleKeys);

        // When / Act
        final List<String> diffs = new ArrayList<>();
        for (final Role role : Role.values()) {
            final Map<String, String> grants = frontend.get(role.code());
            if (grants == null) {
                diffs.add(role.code() + ": missing in permissions.ts");
                continue;
            }
            for (final ModuleKey module : ModuleKey.values()) {
                final String feCell = cell(grants.get(module.code()));
                final String javaCell =
                        cell(Permissions.grant(role, module).map(Action::code).orElse(null));
                if (!feCell.equals(javaCell)) {
                    diffs.add("%s.%s: FE=%s, Java=%s".formatted(role.code(), module.code(), feCell, javaCell));
                }
            }
        }

        // Then / Assert
        assertEquals(
                Arrays.stream(ModuleKey.values()).map(ModuleKey::code).toList(),
                moduleKeys,
                "ModuleKey enum must list the FE MODULE_KEYS in the same order");
        assertEquals(Role.values().length, frontend.size(), "role count differs: FE roles " + frontend.keySet());
        assertTrue(diffs.isEmpty(), "Permission matrix differs from permissions.ts:\n" + String.join("\n", diffs));
    }

    private static Path frontendFile() {
        final String baseDir = System.getProperty("project.basedir", System.getProperty("user.dir"));
        final Path file = Path.of(baseDir).resolve(FE_PERMISSIONS).normalize();
        assertTrue(Files.isRegularFile(file), "Frontend permissions file not found: " + file);
        return file;
    }

    private static List<String> parseModuleKeys(String source) {
        final Matcher block = MODULE_KEYS_BLOCK.matcher(source);
        assertTrue(block.find(), "MODULE_KEYS array not found in permissions.ts");
        final List<String> keys = new ArrayList<>();
        final Matcher quoted = QUOTED.matcher(block.group(1));
        while (quoted.find()) {
            keys.add(quoted.group(1));
        }
        return keys;
    }

    private static Map<String, Map<String, String>> parsePermissions(String source, List<String> moduleKeys) {
        final Matcher block = PERMISSIONS_BLOCK.matcher(source);
        assertTrue(block.find(), "PERMISSIONS literal not found in permissions.ts");
        final Map<String, Map<String, String>> matrix = new LinkedHashMap<>();
        for (final String rawLine : block.group(1).split("\\R")) {
            final String line = rawLine.strip();
            if (line.isEmpty()) {
                continue;
            }
            final Matcher inline = INLINE_ROLE.matcher(line);
            final Matcher constant = CONSTANT_ROLE.matcher(line);
            if (inline.matches()) {
                matrix.put(inline.group(1), parseInlineGrants(inline.group(2)));
            } else if (constant.matches()) {
                matrix.put(constant.group(1), parseReduceConstant(source, constant.group(2), moduleKeys));
            } else {
                throw new AssertionError("Unrecognised PERMISSIONS line, update the parser: " + line);
            }
        }
        return matrix;
    }

    private static Map<String, String> parseInlineGrants(String body) {
        final Map<String, String> grants = new LinkedHashMap<>();
        for (final String entry : body.split(",")) {
            final String trimmed = entry.strip();
            if (trimmed.isEmpty()) {
                continue;
            }
            final Matcher grant = GRANT.matcher(trimmed);
            if (!grant.matches()) {
                throw new AssertionError("Unrecognised grant, update the parser: " + trimmed);
            }
            grants.put(grant.group(1), grant.group(2));
        }
        return grants;
    }

    private static Map<String, String> parseReduceConstant(String source, String name, List<String> moduleKeys) {
        final Matcher reduce =
                Pattern.compile(String.format(REDUCE_TEMPLATE, name)).matcher(source);
        if (!reduce.find()) {
            throw new AssertionError("Unrecognised definition of " + name + ", update the parser");
        }
        final Map<String, String> grants = new LinkedHashMap<>();
        moduleKeys.stream()
                .filter(key -> !key.equals(reduce.group(1)))
                .forEach(key -> grants.put(key, reduce.group(2)));
        return grants;
    }

    private static String cell(String action) {
        return action == null ? "-" : action;
    }
}
